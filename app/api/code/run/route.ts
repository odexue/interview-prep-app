import { z } from "zod";
import { LANGUAGES, listProblemSlugs } from "@/lib/content";
import { db } from "@/lib/db";
import { runTests, summarizeRun } from "@/lib/runner";

const Body = z.object({
  slug: z.string(),
  language: z.enum(LANGUAGES),
  code: z.string().max(100_000),
  kind: z.enum(["run", "submit"]),
  durationSec: z.number().int().min(0).max(24 * 3600).default(0),
});

/** Runs the candidate's code against visible tests (run) or visible + hidden tests (submit). */
export async function POST(request: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!listProblemSlugs().includes(body.slug)) {
    return Response.json({ error: "Unknown problem" }, { status: 404 });
  }

  try {
    const result = await runTests({
      slug: body.slug,
      language: body.language,
      code: body.code,
      includeHidden: body.kind === "submit",
    });
    // Hidden test output can reveal expected values; show names and pass/fail only.
    const tests = result.tests.map((t) => (t.hidden ? { ...t, output: t.status === "fail" ? "(hidden test)" : "" } : t));
    const visibleResult = { ...result, tests };

    await db.codeAttempt.create({
      data: {
        problemSlug: body.slug,
        language: body.language,
        kind: body.kind,
        code: body.code,
        results: visibleResult as object,
        passed: result.passed,
        durationSec: body.durationSec,
      },
    });
    return Response.json({ result: visibleResult, summary: summarizeRun(visibleResult) });
  } catch (err) {
    console.error(err);
    const message =
      err instanceof Error && "code" in err && err.code === "ENOENT"
        ? `Couldn't find the ${body.language === "go" ? "Go" : "Python"} toolchain. Start Docker Desktop, or install it locally (see README).`
        : "The test run failed unexpectedly. Check the server log.";
    return Response.json({ error: message }, { status: 500 });
  }
}
