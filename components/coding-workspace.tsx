"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { saveDraft, resetDraft } from "@/app/coding/actions";
import { Markdown } from "@/components/markdown";
import { MockChat } from "@/components/mock-chat";
import { TimerDisplay, useTimer } from "@/components/timer";
import { postJson } from "@/lib/client-api";
import type { WorkspaceProblem } from "@/lib/coding";
import type { Language } from "@/lib/content";
import type { TranscriptEntry } from "@/lib/mock";
import type { Grade } from "@/lib/rubric";
import type { RunResult } from "@/lib/runner";
import { HowItWorks } from "@/components/how-it-works";

// Monaco touches `window`, so load it only in the browser.
const Editor = dynamic(() => import("@monaco-editor/react").then((m) => m.default), {
  ssr: false,
  loading: () => <div className="muted p-4 text-sm">Loading editor…</div>,
});

const LANG_LABEL: Record<Language, string> = { go: "Go", python: "Python" };

const DARK_QUERY = "(prefers-color-scheme: dark)";

function usePrefersDark(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(DARK_QUERY);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  );
}

interface Props {
  problem: WorkspaceProblem;
  lockedLanguage?: Language;
  mock?: { sessionId: string; transcript: TranscriptEntry[]; grade: Grade | null };
}

export function CodingWorkspace({ problem, lockedLanguage, mock }: Props) {
  const [language, setLanguage] = useState<Language>(lockedLanguage ?? "go");
  const [code, setCode] = useState<Record<Language, string>>({
    go: problem.drafts.go ?? problem.starters.go,
    python: problem.drafts.python ?? problem.starters.python,
  });
  const [tab, setTab] = useState<"problem" | "tests">("problem");
  const [running, setRunning] = useState<"run" | "submit" | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dark = usePrefersDark();
  const lastSummary = useRef<string | undefined>(undefined);
  const timer = useTimer();
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The timer starts when the problem opens.
  useEffect(() => {
    timer.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onCodeChange(value: string | undefined) {
    const next = value ?? "";
    setCode((c) => ({ ...c, [language]: next }));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const lang = language;
    saveTimer.current = setTimeout(() => void saveDraft(problem.slug, lang, next).catch(() => {}), 800);
  }

  async function run(kind: "run" | "submit") {
    setRunning(kind);
    setError(null);
    try {
      const { result, summary } = await postJson<{ result: RunResult; summary: string }>("/api/code/run", {
        slug: problem.slug,
        language,
        code: code[language],
        kind,
        durationSec: timer.elapsed,
      });
      setResult(result);
      lastSummary.current = `${kind === "submit" ? "Submitted (visible + hidden tests)" : "Ran visible tests"}: ${summary}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Run failed");
    } finally {
      setRunning(null);
    }
  }

  async function reset() {
    if (!window.confirm(`Reset your ${LANG_LABEL[language]} code to the starter?`)) return;
    setCode((c) => ({ ...c, [language]: problem.starters[language] }));
    await resetDraft(problem.slug, language);
  }

  const passed = result?.tests.filter((t) => t.status === "pass").length ?? 0;

  return (
    <div className="space-y-4">
      {!mock && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="page-title">{problem.title}</h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="chip">{problem.difficulty}</span>
              {problem.tags.map((t) => (
                <span key={t} className="chip">
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TimerDisplay timer={timer} targetMin={problem.timeLimitMin} />
            <Link href={`/mock?type=coding&problem=${problem.slug}&language=${language}`} className="btn">
              Do this as a mock interview
            </Link>
          </div>
        </div>
      )}
      {!mock && <HowItWorks page="coding-problem" />}
      {mock && (
        <div className="flex justify-end">
          <TimerDisplay timer={timer} targetMin={problem.timeLimitMin} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <section className="card">
            <div className="mb-3 flex gap-1 text-sm">
              <button className={`btn ${tab === "problem" ? "btn-primary" : ""}`} onClick={() => setTab("problem")}>
                Problem
              </button>
              <button className={`btn ${tab === "tests" ? "btn-primary" : ""}`} onClick={() => setTab("tests")}>
                Visible tests
              </button>
            </div>
            <div className={mock ? "max-h-[35vh] overflow-y-auto" : "max-h-[70vh] overflow-y-auto"}>
              {tab === "problem" ? (
                <Markdown>{problem.statement}</Markdown>
              ) : (
                <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 font-mono text-xs">
                  {problem.visibleTests[language]}
                </pre>
              )}
            </div>
          </section>

          {mock && (
            <MockChat
              sessionId={mock.sessionId}
              initialTranscript={mock.transcript}
              initialGrade={mock.grade}
              getContext={() => ({ code: code[language], testSummary: lastSummary.current })}
              compact
            />
          )}
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {lockedLanguage ? (
              <span className="chip">{LANG_LABEL[language]}</span>
            ) : (
              <div className="flex gap-1">
                {(["go", "python"] as const).map((l) => (
                  <button
                    key={l}
                    className={`btn ${language === l ? "btn-primary" : ""}`}
                    onClick={() => {
                      setLanguage(l);
                      setResult(null);
                    }}
                  >
                    {LANG_LABEL[l]}
                  </button>
                ))}
              </div>
            )}
            <button className="btn ml-auto" onClick={reset} disabled={running !== null}>
              Reset
            </button>
            <button className="btn" onClick={() => run("run")} disabled={running !== null}>
              {running === "run" ? "Running…" : "Run tests"}
            </button>
            <button className="btn btn-primary" onClick={() => run("submit")} disabled={running !== null}>
              {running === "submit" ? "Submitting…" : "Submit"}
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-border">
            <Editor
              height="55vh"
              language={language}
              theme={dark ? "vs-dark" : "light"}
              value={code[language]}
              onChange={onCodeChange}
              options={{ minimap: { enabled: false }, fontSize: 13, tabSize: 4, scrollBeyondLastLine: false }}
            />
          </div>

          {error && <p className="text-sm text-bad">{error}</p>}

          {result && (
            <section className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className={`font-semibold ${result.passed ? "text-good" : "text-bad"}`}>
                  {result.error
                    ? result.timedOut
                      ? "Timed out"
                      : "Error"
                    : result.passed
                      ? `All ${result.tests.length} tests passed`
                      : `${passed}/${result.tests.length} tests passed`}
                </span>
                <span className="muted">
                  {(result.durationMs / 1000).toFixed(1)}s ·{" "}
                  {result.mode === "docker" ? "Docker sandbox" : "local (no sandbox)"}
                </span>
              </div>
              {result.mode === "local" && (
                <p className="text-xs text-warn">
                  Docker isn&apos;t running, so this ran directly on your machine with only a timeout. Start
                  Docker Desktop for the isolated sandbox.
                </p>
              )}
              {result.error && (
                <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-surface-2 p-3 font-mono text-xs">
                  {result.error}
                </pre>
              )}
              <ul className="space-y-1.5">
                {result.tests.map((t) => (
                  <li key={t.name} className="text-sm">
                    <details>
                      <summary className="cursor-pointer">
                        <span className={t.status === "pass" ? "text-good" : t.status === "fail" ? "text-bad" : "muted"}>
                          {t.status === "pass" ? "✓" : t.status === "fail" ? "✗" : "–"}
                        </span>{" "}
                        <span className="font-mono text-xs">{t.name}</span>
                        {t.hidden && <span className="chip ml-2">hidden</span>}
                      </summary>
                      {t.output && (
                        <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded bg-surface-2 p-2 font-mono text-xs">
                          {t.output}
                        </pre>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
