import { currentBackend, sessionBackend } from "./ai";
import { loadCompetencies, loadReviewExercise } from "./content";
import { db } from "./db";
import { GRADER_BASE, graderSystem, transcriptText, type MockType } from "./prompts";
import { gradeSchema, ReviewGradeSchema, type Grade, type ReviewGrade, type RubricKind } from "./rubric";

export class NotFoundError extends Error {}

export async function gradeStory(id: number): Promise<Grade> {
  const story = await db.story.findUnique({ where: { id } });
  if (!story) throw new NotFoundError("Story not found");
  const tags = (story.competencies as string[]) ?? [];
  const titles = loadCompetencies()
    .filter((c) => tags.includes(c.id))
    .map((c) => c.title);

  const prompt = `Review this behavioral interview story that a candidate prepared for a Staff Platform Engineer loop. Judge how well it would land in a real interview and how strongly it shows Staff-level behavior.

Competencies the candidate wants it to show: ${titles.length ? titles.join(", ") : "(none tagged)"}

TITLE: ${story.title}
SITUATION: ${story.situation || "(empty)"}
TASK: ${story.task || "(empty)"}
ACTION: ${story.action || "(empty)"}
RESULT: ${story.result || "(empty)"}
METRICS: ${story.metrics || "(empty)"}

In "improvement" for each dimension, suggest concrete rewrites or details to add. In nextPractice, include the follow-up questions an interviewer would most likely ask about this story.`;

  const backend = await currentBackend();
  const grade = await backend.gradeStructured({ system: graderSystem("story"), prompt, schema: gradeSchema("story") });
  await db.story.update({ where: { id }, data: { aiFeedback: grade } });
  return grade;
}

export async function gradeDesignAttempt(id: number): Promise<Grade> {
  const attempt = await db.designAttempt.findUnique({ where: { id }, include: { scenario: true } });
  if (!attempt) throw new NotFoundError("Attempt not found");
  const s = attempt.scenario;

  const prompt = `A candidate practiced this system design problem solo and wrote the notes below in about ${Math.max(1, Math.round(attempt.durationSec / 60))} minutes (target: 45). Grade the design as if it had been presented in a Staff-level interview. Notes are terse by nature, so judge the substance, not the prose.

PROBLEM: ${s.title}
${s.prompt}

AREAS A STRONG ANSWER COVERS:
${(s.focusAreas as string[]).map((f) => `- ${f}`).join("\n")}

CANDIDATE NOTES:
"""
${attempt.notes}
"""`;

  const backend = await currentBackend();
  const grade = await backend.gradeStructured({ system: graderSystem("design"), prompt, schema: gradeSchema("design") });
  await db.designAttempt.update({ where: { id }, data: { aiReview: grade } });
  return grade;
}

const MOCK_RUBRIC: Record<MockType, RubricKind> = {
  "system-design": "design",
  behavioral: "behavioral",
  "deep-dive": "deep-dive",
  coding: "coding",
};

export async function gradeMockSession(id: string): Promise<Grade> {
  const session = await db.mockSession.findUnique({ where: { id }, include: { scenario: true } });
  if (!session) throw new NotFoundError("Session not found");
  const transcript = session.transcript as { role: string; text: string }[];
  if (!transcript.some((t) => t.role === "user")) {
    throw new Error("Answer at least one question before grading.");
  }

  const kind = MOCK_RUBRIC[session.type as MockType] ?? "design";
  let context = "";
  if (session.scenario) context = `PROBLEM: ${session.scenario.title}\n${session.scenario.prompt}\n\n`;
  if (session.type === "coding") {
    const last = await db.codeAttempt.findFirst({
      where: { problemSlug: session.problemSlug ?? "", language: session.language ?? "", createdAt: { gte: session.createdAt } },
      orderBy: { createdAt: "desc" },
    });
    if (last) {
      context += `FINAL CODE (${last.language}, ${last.kind}, ${last.passed ? "all tests passed" : "some tests failed"}):\n\`\`\`\n${last.code}\n\`\`\`\n\n`;
    }
  }

  const prompt = `Grade the candidate's performance in this ${session.type} mock interview for a Staff Platform Engineer role. Only the candidate's turns count; the interviewer's questions are context.

${context}TRANSCRIPT:
${transcriptText(transcript)}`;

  // Grade on the backend the session used, so the CLI/API choice stays consistent.
  const backend = await sessionBackend(session.backend);
  const grade = await backend.gradeStructured({ system: graderSystem(kind), prompt, schema: gradeSchema(kind) });
  await db.mockSession.update({ where: { id }, data: { grade, status: "graded" } });
  return grade;
}

export interface ReviewComment {
  line: number;
  text: string;
}

export async function gradeCodeReview(reviewId: string, comments: ReviewComment[]): Promise<{ id: number; grade: ReviewGrade }> {
  const exercise = loadReviewExercise(reviewId);
  if (!exercise) throw new NotFoundError("Review exercise not found");

  const prompt = `A candidate reviewed this pull request as practice for a Staff Platform Engineer interview. Compare their comments to the planted issues. A planted issue counts as caught if a comment identifies the real problem (roughly the right place and the right reason), even if worded differently. Comments that point out real but unplanted problems are fine and are NOT false positives; false positives are comments that are wrong or flag non-issues.

PR: ${exercise.title}
${exercise.description}

DIFF (line numbers are shown at the start of each line):
${exercise.diff
  .split("\n")
  .map((l, i) => `${i + 1}: ${l}`)
  .join("\n")}

PLANTED ISSUES:
${exercise.plantedIssues.map((p) => `- [${p.id}] line ${p.line}, ${p.severity}: ${p.summary}`).join("\n")}

CANDIDATE COMMENTS:
${comments.length ? comments.map((c) => `- line ${c.line}: ${c.text}`).join("\n") : "(no comments)"}`;

  const backend = await currentBackend();
  const grade = await backend.gradeStructured({
    system: `${GRADER_BASE}\n\nYou are grading a code review exercise. Return one "issues" entry per planted issue, using its id. prioritization and tone are scored 1-4.`,
    prompt,
    schema: ReviewGradeSchema,
  });
  const attempt = await db.reviewAttempt.create({ data: { reviewId, comments: comments as object[], grade } });
  return { id: attempt.id, grade };
}
