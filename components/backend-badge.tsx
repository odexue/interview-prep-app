import { connection } from "next/server";
import { getBackendStatus } from "@/lib/ai";

const LABELS = { api: "Claude API", cli: "Claude CLI", none: "No AI backend" } as const;

export async function BackendBadge() {
  await connection();
  const status = await getBackendStatus();
  const tone = status.kind === "none" ? "text-bad" : status.notice ? "text-warn" : "";
  return (
    <span className={`chip ${tone}`} title={status.notice}>
      AI: {LABELS[status.kind]}
      {status.notice ? " ⚠" : ""}
    </span>
  );
}
