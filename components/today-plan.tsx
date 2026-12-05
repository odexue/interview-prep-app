import type { PlanItem } from "@/lib/guidance";
import { TargetButton } from "./target-button";

export function TodayPlan({ items }: { items: PlanItem[] }) {
  const total = items.reduce((sum, i) => sum + i.minutes, 0);
  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">Today&apos;s plan</h2>
        <span className="muted text-xs">about {total} min · updates as you practice</span>
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <TargetButton
              target={item.target}
              className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left hover:border-accent hover:bg-surface-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{item.title}</span>
                <span className="muted block text-xs">{item.reason}</span>
              </span>
              <span className="chip shrink-0">~{item.minutes} min</span>
              <span className="text-accent" aria-hidden>
                →
              </span>
            </TargetButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
