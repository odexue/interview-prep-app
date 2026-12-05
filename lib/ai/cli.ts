import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { z } from "zod";
import {
  AiError,
  MODEL,
  type AiBackend,
  type ChatRequest,
  type ChatResult,
  type GradeRequest,
} from "./types";

// Runs Claude Code headless (`claude -p`) on the user's subscription.
// Tools, MCP servers, slash commands and user settings are all switched off,
// so it behaves as a plain chat model.

const TIMEOUT_MS = 5 * 60 * 1000;

// An empty working directory, so the CLI picks up no project CLAUDE.md or
// settings, and its saved sessions stay separate from real projects.
const WORKDIR = path.join(os.tmpdir(), "interview-prep-claude-cli");

function childEnv(): NodeJS.ProcessEnv {
  // Without this, an API key set in the environment (for example one the API
  // backend just rejected) would override the subscription login.
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;
  return env;
}

const BASE_ARGS = [
  "-p",
  "--model",
  MODEL,
  "--tools",
  "",
  "--strict-mcp-config",
  "--disable-slash-commands",
  "--setting-sources",
  "project",
];

interface RunOptions {
  args: string[];
  stdin: string;
  onLine?: (line: string) => void;
  signal?: AbortSignal;
}

/** Spawns claude, feeds the prompt on stdin, and resolves with stdout once it exits. */
function runClaude({ args, stdin, onLine, signal }: RunOptions): Promise<string> {
  fs.mkdirSync(WORKDIR, { recursive: true });
  return new Promise((resolve, reject) => {
    const child = spawn("claude", [...BASE_ARGS, ...args], {
      cwd: WORKDIR,
      env: childEnv(),
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), TIMEOUT_MS);
    const onAbort = () => child.kill("SIGTERM");
    signal?.addEventListener("abort", onAbort, { once: true });

    readline.createInterface({ input: child.stdout }).on("line", (line) => {
      stdout += line + "\n";
      onLine?.(line);
    });
    child.stderr.on("data", (d) => (stderr += d.toString()));

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(new AiError(`Could not start the Claude CLI: ${err.message}`, "no-backend"));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      if (code === 0) resolve(stdout);
      else
        reject(
          new AiError(
            `The Claude CLI exited with code ${code}. ${stderr.trim().slice(0, 300)}`,
            "failed",
          ),
        );
    });

    child.stdin.end(stdin);
  });
}

const ResultLine = z.object({
  type: z.literal("result"),
  is_error: z.boolean(),
  session_id: z.string(),
  result: z.string().optional(),
  stop_reason: z.string().nullish(),
  structured_output: z.unknown().optional(),
});

/** The CLI's validator rejects the draft 2020-12 `$schema` URI Zod emits by default. */
export function cliJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { target: "draft-7" }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

function parseJsonLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

export const cliBackend: AiBackend = {
  kind: "cli",

  async streamChat(req: ChatRequest): Promise<ChatResult> {
    let result: z.infer<typeof ResultLine> | undefined;
    let streamed = "";

    await runClaude({
      args: [
        "--effort",
        req.effort ?? "medium",
        "--system-prompt",
        req.system,
        "--output-format",
        "stream-json",
        "--include-partial-messages",
        "--verbose",
        ...(req.cliSessionId ? ["--resume", req.cliSessionId] : []),
      ],
      stdin: req.userText,
      signal: req.signal,
      onLine: (line) => {
        const msg = parseJsonLine(line) as
          | { type?: string; event?: { type?: string; delta?: { type?: string; text?: string } } }
          | undefined;
        if (
          msg?.type === "stream_event" &&
          msg.event?.type === "content_block_delta" &&
          msg.event.delta?.type === "text_delta" &&
          msg.event.delta.text
        ) {
          streamed += msg.event.delta.text;
          req.onText(msg.event.delta.text);
        }
        const parsed = ResultLine.safeParse(msg);
        if (parsed.success) result = parsed.data;
      },
    });

    if (!result) throw new AiError("The Claude CLI ended without a result.", "failed");
    if (result.stop_reason === "refusal") return { text: "", refused: true };
    if (result.is_error) {
      throw new AiError(`The Claude CLI reported an error: ${result.result ?? "unknown"}`, "failed");
    }
    return { text: result.result ?? streamed, refused: false, cliSessionId: result.session_id };
  },

  async gradeStructured<T>(req: GradeRequest<T>): Promise<T> {
    const stdout = await runClaude({
      args: [
        "--effort",
        req.effort ?? "high",
        "--system-prompt",
        req.system,
        "--output-format",
        "json",
        "--json-schema",
        JSON.stringify(cliJsonSchema(req.schema)),
        "--no-session-persistence",
      ],
      stdin: req.prompt,
    });

    const parsed = ResultLine.safeParse(parseJsonLine(stdout.trim()));
    if (!parsed.success) throw new AiError("The Claude CLI returned unreadable output.", "failed");
    if (parsed.data.stop_reason === "refusal") {
      throw new AiError("Claude declined to grade this. Try rephrasing your answer.", "refused");
    }
    if (parsed.data.is_error || parsed.data.structured_output == null) {
      throw new AiError("Claude returned a grade in an unexpected format. Try again.", "failed");
    }
    return req.schema.parse(parsed.data.structured_output);
  },
};

/** True when the `claude` command can be run. */
export function cliAvailable(): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn("claude", ["--version"], { stdio: "ignore", env: childEnv() });
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
}
