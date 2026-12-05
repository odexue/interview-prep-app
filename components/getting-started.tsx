import { setOnboardingHidden } from "@/app/actions";
import type { ChecklistStep } from "@/lib/guidance";
import { TargetButton } from "./target-button";

export function GettingStarted({ steps }: { steps: ChecklistStep[] }) {
  const done = steps.filter((s) => s.done).length;
  const hide = setOnboardingHidden.bind(null, true);

  if (done === steps.length) {
    return (
      <section className="card flex flex-wrap items-center justify-between gap-3 text-sm">
        <span>
          <span className="font-semibold text-good">All set.</span> You&apos;ve tried every part of the
          app. Follow Today&apos;s plan below each day.
        </span>
        <form action={hide}>
          <button className="muted text-xs hover:text-text">Hide</button>
        </form>
      </section>
    );
  }

  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Getting started</h2>
          <p className="muted text-sm">
            Try each part of the app once. Steps tick off on their own as you go.
          </p>
        </div>
        <form action={hide}>
          <button className="muted text-xs hover:text-text">Hide</button>
        </form>
      </div>

      <div className="space-y-1">
        <div className="muted text-xs">
          {done} of {steps.length} done
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(done / steps.length) * 100}%` }} />
        </div>
      </div>

      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li
            key={s.id}
            className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 ${s.done ? "border-border opacity-60" : "border-border"}`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                s.done ? "bg-good text-accent-contrast" : "bg-surface-2"
              }`}
              aria-hidden
            >
              {s.done ? "✓" : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-medium ${s.done ? "line-through" : ""}`}>{s.title}</div>
              <div className="muted text-xs">{s.why}</div>
            </div>
            {!s.done && (
              <TargetButton target={s.target} className="btn btn-primary">
                Start
              </TargetButton>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
