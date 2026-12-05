import type { z } from "zod";

export const MODEL = "claude-opus-5-5";

export type BackendKind = "api" | "cli";

export type Effort = "low" | "medium" | "high";

export interface ChatRequest {
  system: string;
  /** API backend: prior Anthropic MessageParam[] history. Ignored by the CLI backend. */
  history: unknown[];
  /** CLI backend: session to resume. Ignored by the API backend. */
  cliSessionId?: string | null;
  userText: string;
  effort?: Effort;
  onText: (delta: string) => void;
  signal?: AbortSignal;
}

export interface ChatResult {
  text: string;
  /** True when the model declined; nothing should be persisted for this turn. */
  refused: boolean;
  /** API backend: full history including this turn, to store back on the session. */
  history?: unknown[];
  /** CLI backend: session id to resume next turn. */
  cliSessionId?: string;
}

export interface GradeRequest<T> {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  effort?: Effort;
}

export interface AiBackend {
  kind: BackendKind;
  streamChat(req: ChatRequest): Promise<ChatResult>;
  gradeStructured<T>(req: GradeRequest<T>): Promise<T>;
}

/** Errors meant to be shown to the user as-is. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly code: "refused" | "no-backend" | "backend-mismatch" | "failed",
  ) {
    super(message);
  }
}
