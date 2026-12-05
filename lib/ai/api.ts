import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import {
  AiError,
  MODEL,
  type AiBackend,
  type ChatRequest,
  type ChatResult,
  type GradeRequest,
} from "./types";

// Server-side refusal fallback: if Opus declines, the API retries on a
// server-chosen fallback model within the same call.
const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01" as Anthropic.Beta.AnthropicBeta],
  fallbacks: "default" as const,
};

let client: Anthropic | undefined;

/** Uses ANTHROPIC_API_KEY or an `ant auth login` profile, resolved by the SDK. */
export function getClient(): Anthropic {
  client ??= new Anthropic();
  return client;
}

export const apiBackend: AiBackend = {
  kind: "api",

  async streamChat(req: ChatRequest): Promise<ChatResult> {
    const messages = [
      ...(req.history as Anthropic.Beta.BetaMessageParam[]),
      { role: "user", content: req.userText } satisfies Anthropic.Beta.BetaMessageParam,
    ];

    const stream = getClient().beta.messages.stream(
      {
        model: MODEL,
        max_tokens: 64000,
        system: req.system,
        messages,
        output_config: { effort: req.effort ?? "medium" },
        // Cache the growing conversation prefix so each turn re-reads it cheaply.
        cache_control: { type: "ephemeral" },
        ...FALLBACK,
      },
      { signal: req.signal },
    );
    stream.on("text", (delta) => req.onText(delta));

    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      return { text: "", refused: true };
    }

    const text = final.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");

    // Append the full content (thinking blocks included) so history stays append-only.
    const history = [
      ...messages,
      { role: "assistant", content: final.content as Anthropic.Beta.BetaContentBlockParam[] },
    ];
    return { text, refused: false, history };
  },

  async gradeStructured<T>(req: GradeRequest<T>): Promise<T> {
    const response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: req.system,
      messages: [{ role: "user", content: req.prompt }],
      output_config: { effort: req.effort ?? "high", format: zodOutputFormat(req.schema) },
      ...FALLBACK,
    });
    if (response.stop_reason === "refusal") {
      throw new AiError("Claude declined to grade this. Try rephrasing your answer.", "refused");
    }
    if (response.parsed_output == null) {
      throw new AiError("Claude returned a grade in an unexpected format. Try again.", "failed");
    }
    return req.schema.parse(response.parsed_output);
  },
};
