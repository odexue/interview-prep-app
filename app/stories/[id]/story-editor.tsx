"use client";

import { useState, useTransition } from "react";
import { Scorecard } from "@/components/scorecard";
import { postJson } from "@/lib/client-api";
import type { Grade } from "@/lib/rubric";
import { deleteStory, saveStory, type StoryInput } from "../actions";

interface Props {
  story: StoryInput & { id: number };
  feedback: Grade | null;
  competencies: { id: string; title: string }[];
}

const FIELDS = [
  { key: "situation", label: "Situation", hint: "Context and stakes. Keep it short.", rows: 3 },
  { key: "task", label: "Task", hint: "What you were responsible for, and why it was hard.", rows: 3 },
  { key: "action", label: "Action", hint: "What YOU did. Use 'I', not 'we'. Most of the story goes here.", rows: 8 },
  { key: "result", label: "Result", hint: "Outcome, with numbers if you can. What you learned.", rows: 4 },
  { key: "metrics", label: "Key metrics", hint: "e.g. lead time 3 weeks → 2 days; 40 teams migrated", rows: 2 },
] as const;

export function StoryEditor({ story, feedback: initialFeedback, competencies }: Props) {
  const [form, setForm] = useState<StoryInput>(story);
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [reviewing, setReviewing] = useState(false);

  function update<K extends keyof StoryInput>(key: K, value: StoryInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  }

  function toggleCompetency(id: string) {
    update(
      "competencies",
      form.competencies.includes(id)
        ? form.competencies.filter((c) => c !== id)
        : [...form.competencies, id],
    );
  }

  async function save() {
    setError(null);
    try {
      await saveStory(story.id, form);
      setDirty(false);
    } catch {
      setError("Couldn't save. Check that the title isn't empty.");
      throw new Error("save failed");
    }
  }

  async function getFeedback() {
    setReviewing(true);
    setError(null);
    try {
      if (dirty) await save();
      const { grade } = await postJson<{ grade: Grade }>("/api/review", { kind: "story", id: story.id });
      setFeedback(grade);
    } catch (e) {
      if (e instanceof Error && e.message !== "save failed") setError(e.message);
    } finally {
      setReviewing(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <input
          className="input text-lg font-semibold"
          value={form.title}
          onChange={(e) => update("title", e.target.value)}
          aria-label="Story title"
        />
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={f.key}>
              {f.label} <span className="muted font-normal">· {f.hint}</span>
            </label>
            <textarea
              id={f.key}
              className="input"
              rows={f.rows}
              value={form[f.key]}
              onChange={(e) => update(f.key, e.target.value)}
            />
          </div>
        ))}

        <div>
          <span className="label">Competencies this story shows</span>
          <div className="flex flex-wrap gap-2">
            {competencies.map((c) => {
              const on = form.competencies.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCompetency(c.id)}
                  className={`chip cursor-pointer ${on ? "border-accent text-accent" : ""}`}
                  aria-pressed={on}
                >
                  {c.title}
                </button>
              );
            })}
          </div>
        </div>

        {error && <p className="text-sm text-bad">{error}</p>}

        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={saving || !dirty} onClick={() => startSave(save)}>
            {saving ? "Saving…" : dirty ? "Save" : "Saved"}
          </button>
          <button className="btn" disabled={reviewing} onClick={getFeedback}>
            {reviewing ? "Getting feedback… (up to a minute)" : "Get AI feedback"}
          </button>
          <button
            className="btn ml-auto text-bad"
            onClick={() => {
              if (window.confirm("Delete this story?")) void deleteStory(story.id);
            }}
          >
            Delete
          </button>
        </div>
      </div>

      <div>
        {feedback ? (
          <Scorecard grade={feedback} title="Feedback" />
        ) : (
          <div className="card muted text-sm">
            Feedback appears here: a level, a score per STAR dimension, and how to tighten the story.
          </div>
        )}
      </div>
    </div>
  );
}
