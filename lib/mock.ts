import { loadCompetencies, loadProblemMeta, loadProblemStatement, type Language } from "./content";
import { db } from "./db";
import {
  behavioralPrompt,
  codingPrompt,
  deepDivePrompt,
  systemDesignPrompt,
  type HintLevel,
  type MockType,
} from "./prompts";

export interface TranscriptEntry {
  role: "user" | "assistant";
  text: string;
}

export type MockEvent =
  | { t: "delta"; v: string }
  | { t: "done" }
  | { t: "refused" }
  | { t: "error"; message: string };

// Sent as the first user turn so the interviewer opens the conversation.
// It's not shown in the transcript and isn't graded.
export const KICKOFF = "(The candidate has joined the interview. Please begin.)";

export async function systemPromptFor(session: {
  type: string;
  scenarioId: string | null;
  problemSlug: string | null;
  language: string | null;
  hintLevel: string | null;
}): Promise<string> {
  const type = session.type as MockType;
  if (type === "system-design") {
    const s = session.scenarioId ? await db.scenario.findUnique({ where: { id: session.scenarioId } }) : null;
    if (!s) throw new Error("This mock's system design problem no longer exists.");
    return systemDesignPrompt({
      id: s.id,
      title: s.title,
      prompt: s.prompt,
      difficulty: s.difficulty,
      focusAreas: s.focusAreas as string[],
      hints: s.hints as string[],
    });
  }
  if (type === "behavioral") return behavioralPrompt(loadCompetencies());
  if (type === "deep-dive") return deepDivePrompt();
  if (type === "coding") {
    if (!session.problemSlug) throw new Error("This coding mock has no problem.");
    return codingPrompt(
      loadProblemMeta(session.problemSlug),
      loadProblemStatement(session.problemSlug),
      (session.language ?? "go") as Language,
      (session.hintLevel ?? "light") as HintLevel,
    );
  }
  throw new Error(`Unknown mock type: ${session.type}`);
}
