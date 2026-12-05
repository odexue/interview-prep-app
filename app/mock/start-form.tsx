"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { MOCK_LABELS, MOCK_TYPES, type MockType } from "@/lib/prompts";
import { startMock } from "./actions";

interface Props {
  scenarios: { id: string; title: string }[];
  problems: { slug: string; title: string }[];
  initial: { type?: string; scenario?: string; problem?: string; language?: string };
  disabled: boolean;
  backendLabel: string;
}

const DESCRIPTIONS: Record<MockType, string> = {
  "system-design": "45 min. Platform design with probing on tradeoffs, failure modes and adoption.",
  behavioral: "45 min. Staff leadership stories with STAR follow-ups.",
  "deep-dive": "30 min. Rapid technical drilling on Kubernetes, IaC, CI/CD, SRE and more.",
  coding: "Live coding in Go or Python with an interviewer who sees your code and test results.",
};

export function StartForm({ scenarios, problems, initial, disabled, backendLabel }: Props) {
  const [type, setType] = useState<MockType>(
    (MOCK_TYPES as readonly string[]).includes(initial.type ?? "") ? (initial.type as MockType) : "system-design",
  );

  return (
    <form action={startMock} className="card space-y-5">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="label">Interview type</legend>
        {MOCK_TYPES.map((t) => (
          <label
            key={t}
            className={`cursor-pointer rounded-lg border p-3 text-sm ${type === t ? "border-accent" : "border-border"}`}
          >
            <input
              type="radio"
              name="type"
              value={t}
              checked={type === t}
              onChange={() => setType(t)}
              className="sr-only"
            />
            <span className="font-medium">{MOCK_LABELS[t]}</span>
            <span className="muted mt-1 block">{DESCRIPTIONS[t]}</span>
          </label>
        ))}
      </fieldset>

      {type === "system-design" && (
        <div>
          <label className="label" htmlFor="scenario">
            Problem
          </label>
          <select id="scenario" name="scenario" className="input" defaultValue={initial.scenario}>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {type === "coding" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="label" htmlFor="problem">
              Problem
            </label>
            <select id="problem" name="problem" className="input" defaultValue={initial.problem}>
              {problems.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="language">
              Language
            </label>
            <select id="language" name="language" className="input" defaultValue={initial.language ?? "go"}>
              <option value="go">Go</option>
              <option value="python">Python</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="hintLevel">
              Hints
            </label>
            <select id="hintLevel" name="hintLevel" className="input" defaultValue="light">
              <option value="none">None (realistic)</option>
              <option value="light">Light nudges when stuck</option>
              <option value="generous">Generous (tiered hints)</option>
            </select>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton disabled={disabled || (type === "coding" && problems.length === 0)} />
        <span className="muted text-xs">Runs on {backendLabel} with Claude Opus 5.5.</span>
      </div>
    </form>
  );
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-primary" disabled={disabled || pending}>
      {pending ? "Starting…" : "Start interview"}
    </button>
  );
}
