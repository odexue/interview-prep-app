"use client";

import { Fragment, useState } from "react";
import { ScoreBar } from "@/components/scorecard";
import { postJson } from "@/lib/client-api";
import { LEVEL_LABELS, type ReviewGrade } from "@/lib/rubric";

interface Props {
  exercise: { id: string; title: string; language: string; description: string; diff: string };
  plantedCount: number;
}

interface Planted {
  id: string;
  line: number;
  severity: string;
  summary: string;
}

interface Comment {
  line: number;
  text: string;
}

function lineTone(line: string): string {
  if (line.startsWith("+++") || line.startsWith("---") || line.startsWith("diff ")) return "muted";
  if (line.startsWith("@@")) return "text-accent";
  if (line.startsWith("+")) return "bg-good/10";
  if (line.startsWith("-")) return "bg-bad/10";
  return "";
}

export function ReviewExercise({ exercise, plantedCount }: Props) {
  const lines = exercise.diff.split("\n");
  const [comments, setComments] = useState<Comment[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<ReviewGrade | null>(null);
  const [planted, setPlanted] = useState<Planted[]>([]);
  const [error, setError] = useState<string | null>(null);

  function addComment() {
    if (editing === null || !draft.trim()) return;
    setComments((c) => [...c, { line: editing, text: draft.trim() }].sort((a, b) => a.line - b.line));
    setDraft("");
    setEditing(null);
  }

  async function submit() {
    setGrading(true);
    setError(null);
    try {
      const res = await postJson<{ grade: ReviewGrade; planted: Planted[] }>("/api/code/review", {
        reviewId: exercise.id,
        comments,
      });
      setGrade(res.grade);
      setPlanted(res.planted);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Grading failed");
    } finally {
      setGrading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{exercise.title}</h1>
        <p className="muted mt-1 text-sm">{exercise.description}</p>
        <p className="mt-2 text-xs">
          This PR has {plantedCount} planted issues of varying severity. Click a line number to comment.
        </p>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full border-collapse font-mono text-xs">
          <tbody>
            {lines.map((line, i) => {
              const n = i + 1;
              const lineComments = comments.filter((c) => c.line === n);
              return (
                <Fragment key={n}>
                  <tr className={lineTone(line)}>
                    <td className="w-10 select-none border-r border-border px-2 text-right align-top">
                      <button
                        className="muted hover:text-accent"
                        onClick={() => {
                          setEditing(n);
                          setDraft("");
                        }}
                        disabled={grade !== null}
                        title="Comment on this line"
                      >
                        {n}
                      </button>
                    </td>
                    <td className="whitespace-pre px-3 py-0.5">{line || " "}</td>
                  </tr>
                  {lineComments.map((c, j) => (
                    <tr key={`c${j}`}>
                      <td />
                      <td className="px-3 py-1">
                        <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-2 p-2 font-sans text-sm">
                          <span className="flex-1 whitespace-pre-wrap">{c.text}</span>
                          {!grade && (
                            <button
                              className="muted text-xs hover:text-bad"
                              onClick={() => setComments((cs) => cs.filter((x) => x !== c))}
                            >
                              remove
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {editing === n && (
                    <tr>
                      <td />
                      <td className="px-3 py-2">
                        <div className="space-y-2 font-sans">
                          <textarea
                            className="input"
                            rows={3}
                            autoFocus
                            placeholder={`Comment on line ${n}…`}
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) addComment();
                            }}
                          />
                          <div className="flex gap-2">
                            <button className="btn btn-primary" onClick={addComment} disabled={!draft.trim()}>
                              Add comment
                            </button>
                            <button className="btn" onClick={() => setEditing(null)}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {error && <p className="text-sm text-bad">{error}</p>}
      {!grade && (
        <div className="flex items-center gap-3">
          <button className="btn btn-primary" onClick={submit} disabled={grading}>
            {grading ? "Grading… (up to a minute)" : `Submit review (${comments.length} comment${comments.length === 1 ? "" : "s"})`}
          </button>
        </div>
      )}

      {grade && <ReviewResult grade={grade} planted={planted} />}
    </div>
  );
}

function ReviewResult({ grade, planted }: { grade: ReviewGrade; planted: Planted[] }) {
  const caught = grade.issues.filter((i) => i.caught).length;
  return (
    <section className="card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">
          Caught {caught} of {grade.issues.length} planted issues
        </h2>
        <span className="chip text-sm font-semibold">Level: {LEVEL_LABELS[grade.overallLevel]}</span>
      </div>
      <p className="text-sm leading-relaxed">{grade.summary}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 text-sm">
          <span className="font-medium">Prioritization {grade.prioritization}/4</span>
          <ScoreBar score={grade.prioritization} />
        </div>
        <div className="space-y-1 text-sm">
          <span className="font-medium">Tone {grade.tone}/4</span>
          <ScoreBar score={grade.tone} />
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {grade.issues.map((i) => {
          const p = planted.find((x) => x.id === i.issueId);
          return (
            <li key={i.issueId} className="flex gap-2">
              <span className={i.caught ? "text-good" : "text-bad"}>{i.caught ? "✓" : "✗"}</span>
              <span>
                {p ? (
                  <>
                    <span className="font-medium">
                      Line {p.line} ({p.severity}):
                    </span>{" "}
                    {p.summary}
                  </>
                ) : (
                  <span className="font-mono text-xs">{i.issueId}</span>
                )}
                <span className="muted block">{i.feedback}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {grade.falsePositives.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">False alarms</h3>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">
            {grade.falsePositives.map((f, i) => (
              <li key={i}>
                “{f.comment}”: {f.why}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold">Practice next</h3>
        <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">
          {grade.nextPractice.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
