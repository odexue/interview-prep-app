"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Markdown } from "@/components/markdown";
import { Scorecard } from "@/components/scorecard";
import { TimerDisplay, useTimer } from "@/components/timer";
import { postJson } from "@/lib/client-api";
import type { Grade } from "@/lib/rubric";
import { saveAttempt } from "../actions";
import { HowItWorks } from "@/components/how-it-works";

interface Props {
  scenario: {
    id: string;
    title: string;
    prompt: string;
    difficulty: string;
    focusAreas: string[];
    hints: string[];
  };
}

const TEMPLATE = `## Requirements and scale
-

## High-level design
-

## Key components and data
-

## Tradeoffs
-

## Failure modes and operations
-

## Rollout, migration and adoption
-
`;

export function Practice({ scenario }: Props) {
  const router = useRouter();
  const timer = useTimer();
  const [notes, setNotes] = useState(TEMPLATE);
  const [preview, setPreview] = useState(false);
  const [hintsShown, setHintsShown] = useState(0);
  const [showFocus, setShowFocus] = useState(false);
  const [busy, setBusy] = useState<"save" | "review" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<Grade | null>(null);

  async function submit(withReview: boolean) {
    setBusy(withReview ? "review" : "save");
    setError(null);
    timer.pause();
    try {
      const { id } = await saveAttempt({ scenarioId: scenario.id, notes, durationSec: timer.elapsed });
      if (withReview) {
        const { grade } = await postJson<{ grade: Grade }>("/api/review", { kind: "design", id });
        setReview(grade);
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title">{scenario.title}</h1>
          <span className="chip mt-2">{scenario.difficulty}</span>
        </div>
        <TimerDisplay timer={timer} targetMin={45} />
      </div>

      <HowItWorks page="design-practice" />

      <section className="card space-y-4">
        <p className="leading-relaxed">{scenario.prompt}</p>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn"
            disabled={hintsShown >= scenario.hints.length}
            onClick={() => setHintsShown((n) => n + 1)}
          >
            {hintsShown >= scenario.hints.length ? "No more hints" : `Show hint (${hintsShown}/${scenario.hints.length})`}
          </button>
          <button className="btn" onClick={() => setShowFocus((v) => !v)}>
            {showFocus ? "Hide" : "Show"} what a strong answer covers
          </button>
          <Link href={`/mock?type=system-design&scenario=${scenario.id}`} className="btn">
            Do this as a mock interview
          </Link>
        </div>
        {hintsShown > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {scenario.hints.slice(0, hintsShown).map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        {showFocus && (
          <ul className="muted list-disc space-y-1 pl-5 text-sm">
            {scenario.focusAreas.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Your design notes</h2>
          <div className="flex gap-1 text-sm">
            <button className={`btn ${!preview ? "btn-primary" : ""}`} onClick={() => setPreview(false)}>
              Write
            </button>
            <button className={`btn ${preview ? "btn-primary" : ""}`} onClick={() => setPreview(true)}>
              Preview
            </button>
          </div>
        </div>
        {preview ? (
          <div className="card min-h-96">
            <Markdown>{notes}</Markdown>
          </div>
        ) : (
          <textarea
            className="input min-h-96 font-mono"
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              if (!timer.running && timer.elapsed === 0) timer.start();
            }}
            aria-label="Design notes"
          />
        )}
        <p className="muted text-xs">Markdown supported. The timer starts when you begin typing.</p>
      </section>

      {error && <p className="text-sm text-bad">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" disabled={busy !== null} onClick={() => submit(true)}>
          {busy === "review" ? "Reviewing… (up to a minute)" : "Save and get AI review"}
        </button>
        <button className="btn" disabled={busy !== null} onClick={() => submit(false)}>
          {busy === "save" ? "Saving…" : "Save attempt"}
        </button>
      </div>

      {review && <Scorecard grade={review} title="AI review" />}
    </div>
  );
}
