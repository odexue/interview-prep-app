import Anthropic from "@anthropic-ai/sdk";
import { apiBackend, getClient } from "./api";
import { cliAvailable, cliBackend } from "./cli";
import { AiError, MODEL, type AiBackend, type BackendKind } from "./types";

export * from "./types";

export interface BackendStatus {
  kind: BackendKind | "none";
  /** Shown to the user when the app fell back or nothing is available. */
  notice?: string;
}

const CACHE_MS = 5 * 60 * 1000;
let cached: { status: BackendStatus; at: number } | undefined;

/**
 * Picks the AI backend: the Claude API when the SDK finds a working credential
 * (ANTHROPIC_API_KEY or an `ant auth login` profile), otherwise the Claude CLI.
 * AI_BACKEND=api|cli forces one. The result is cached for five minutes.
 */
export async function getBackendStatus(force = false): Promise<BackendStatus> {
  if (!force && cached && Date.now() - cached.at < CACHE_MS) return cached.status;
  const status = await detect();
  cached = { status, at: Date.now() };
  return status;
}

async function detect(): Promise<BackendStatus> {
  const forced = process.env.AI_BACKEND;
  if (forced === "cli") return cliStatus();
  if (forced === "api") return { kind: "api" };

  const api = await probeApi();
  if (api.ok) return { kind: "api" };

  const cli = await cliStatus();
  if (cli.kind === "cli" && api.notice) return { kind: "cli", notice: api.notice };
  return cli;
}

async function probeApi(): Promise<{ ok: boolean; notice?: string }> {
  try {
    // Free metadata call; proves the credential works before we rely on it.
    await getClient().models.retrieve(MODEL);
    return { ok: true };
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      return { ok: false, notice: "Your Anthropic API credential was rejected, so the app is using the Claude CLI instead." };
    }
    if (err instanceof Anthropic.APIConnectionError) {
      return { ok: false, notice: "Couldn't reach the Claude API, so the app is using the Claude CLI instead." };
    }
    if (err instanceof Anthropic.APIError) {
      return { ok: false, notice: `The Claude API returned an error (${err.status}), so the app is using the Claude CLI instead.` };
    }
    // No credential configured at all: the normal starting state, no notice needed.
    return { ok: false };
  }
}

async function cliStatus(): Promise<BackendStatus> {
  if (await cliAvailable()) return { kind: "cli" };
  return {
    kind: "none",
    notice:
      "No AI backend found. Add an ANTHROPIC_API_KEY, run `ant auth login`, or install and log in to the Claude CLI.",
  };
}

export function backendFor(kind: BackendKind): AiBackend {
  return kind === "api" ? apiBackend : cliBackend;
}

/** The backend to start a new session or grade with. Throws if none is available. */
export async function currentBackend(): Promise<AiBackend> {
  const status = await getBackendStatus();
  if (status.kind === "none") throw new AiError(status.notice ?? "No AI backend available.", "no-backend");
  return backendFor(status.kind);
}

/** The backend an existing session started on, if it is still available. */
export async function sessionBackend(kind: string): Promise<AiBackend> {
  const status = await getBackendStatus();
  if ((kind !== "api" && kind !== "cli") || status.kind !== kind) {
    const label = kind === "api" ? "the Claude API" : "the Claude CLI";
    throw new AiError(
      `This session was started on ${label}, which isn't available right now. Start a new session to continue.`,
      "backend-mismatch",
    );
  }
  return backendFor(kind);
}
