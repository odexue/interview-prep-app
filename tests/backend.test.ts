import Anthropic from "@anthropic-ai/sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";

const retrieve = vi.fn();
const cliAvailable = vi.fn();

vi.mock("@/lib/ai/api", () => ({
  apiBackend: { kind: "api" },
  getClient: () => ({ models: { retrieve } }),
}));
vi.mock("@/lib/ai/cli", () => ({
  cliBackend: { kind: "cli" },
  cliAvailable: () => cliAvailable(),
}));

const { getBackendStatus, sessionBackend } = await import("@/lib/ai");

function authError() {
  return new Anthropic.AuthenticationError(401, { type: "error" }, "invalid x-api-key", new Headers());
}

describe("getBackendStatus", () => {
  beforeEach(() => {
    retrieve.mockReset();
    cliAvailable.mockReset();
    delete process.env.AI_BACKEND;
  });

  it("uses the API when the credential works", async () => {
    retrieve.mockResolvedValue({ id: "claude-opus-5-5" });
    expect(await getBackendStatus(true)).toEqual({ kind: "api" });
  });

  it("falls back to the CLI quietly when no credential is configured", async () => {
    retrieve.mockRejectedValue(new Error("Could not resolve authentication method"));
    cliAvailable.mockResolvedValue(true);
    expect(await getBackendStatus(true)).toEqual({ kind: "cli" });
  });

  it("falls back to the CLI with a notice when the credential is rejected", async () => {
    retrieve.mockRejectedValue(authError());
    cliAvailable.mockResolvedValue(true);
    const status = await getBackendStatus(true);
    expect(status.kind).toBe("cli");
    expect(status.notice).toMatch(/rejected/);
  });

  it("reports no backend when neither works", async () => {
    retrieve.mockRejectedValue(new Error("no credentials"));
    cliAvailable.mockResolvedValue(false);
    const status = await getBackendStatus(true);
    expect(status.kind).toBe("none");
    expect(status.notice).toBeTruthy();
  });

  it("honors AI_BACKEND=cli", async () => {
    process.env.AI_BACKEND = "cli";
    cliAvailable.mockResolvedValue(true);
    expect(await getBackendStatus(true)).toEqual({ kind: "cli" });
    expect(retrieve).not.toHaveBeenCalled();
  });

  it("caches the result until forced", async () => {
    retrieve.mockResolvedValue({});
    await getBackendStatus(true);
    await getBackendStatus();
    expect(retrieve).toHaveBeenCalledTimes(1);
  });
});

describe("sessionBackend", () => {
  it("refuses to continue a session on a different backend", async () => {
    retrieve.mockRejectedValue(new Error("no credentials"));
    cliAvailable.mockResolvedValue(true);
    await getBackendStatus(true);
    await expect(sessionBackend("api")).rejects.toThrow(/Start a new session/);
    await expect(sessionBackend("cli")).resolves.toMatchObject({ kind: "cli" });
  });
});
