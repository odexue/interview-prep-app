import { z } from "zod";
import { AiError, sessionBackend } from "@/lib/ai";
import { db } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { KICKOFF, systemPromptFor, type MockEvent, type TranscriptEntry } from "@/lib/mock";

const Body = z.object({
  text: z.string().max(20_000),
  kickoff: z.boolean().optional(),
  // Coding mocks: current editor contents and latest test summary, sent to the
  // interviewer but not shown in the transcript.
  code: z.string().max(100_000).optional(),
  testSummary: z.string().max(20_000).optional(),
});

/**
 * Sends one candidate turn and streams the interviewer's reply as NDJSON
 * events. The turn is saved only after the reply completes successfully.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/mock/[id]/message">) {
  const { id } = await ctx.params;
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const session = await db.mockSession.findUnique({ where: { id } });
  if (!session) return Response.json({ error: "Session not found" }, { status: 404 });
  if (session.status === "graded") {
    return Response.json({ error: "This session has been graded. Start a new one to continue." }, { status: 409 });
  }

  const transcript = session.transcript as unknown as TranscriptEntry[];
  if (body.kickoff && transcript.length > 0) {
    return Response.json({ error: "Session already started" }, { status: 409 });
  }
  if (!body.kickoff && !body.text.trim()) {
    return Response.json({ error: "Message is empty" }, { status: 400 });
  }

  let backend;
  let system: string;
  try {
    backend = await sessionBackend(session.backend);
    system = await systemPromptFor(session);
  } catch (err) {
    return errorResponse(err);
  }

  let userText = body.kickoff ? KICKOFF : body.text;
  if (body.code !== undefined) {
    userText += `\n\n[Current code]\n\`\`\`\n${body.code}\n\`\`\``;
    if (body.testSummary) userText += `\n\n[Latest test results]\n${body.testSummary}`;
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: MockEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        const result = await backend.streamChat({
          system,
          history: session.messages as unknown[],
          cliSessionId: session.cliSessionId,
          userText,
          onText: (v) => send({ t: "delta", v }),
          signal: request.signal,
        });
        if (result.refused) {
          send({ t: "refused" });
        } else {
          const next: TranscriptEntry[] = [
            ...transcript,
            ...(body.kickoff ? [] : [{ role: "user" as const, text: body.text }]),
            { role: "assistant", text: result.text },
          ];
          await db.mockSession.update({
            where: { id },
            data: {
              transcript: next as object[],
              ...(result.history ? { messages: result.history as object[] } : {}),
              ...(result.cliSessionId ? { cliSessionId: result.cliSessionId } : {}),
            },
          });
          send({ t: "done" });
        }
      } catch (err) {
        if (!(err instanceof AiError)) console.error(err);
        send({ t: "error", message: err instanceof Error ? err.message : "Something went wrong" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}
