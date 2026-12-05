import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { setOnboardingHidden } from "@/app/actions";
import { GettingStarted } from "@/components/getting-started";
import { Loading } from "@/components/loading";
import { TodayPlan } from "@/components/today-plan";
import { getDashboard } from "@/lib/dashboard";
import { getChecklist, getTodayPlan } from "@/lib/guidance";
import { getGuidanceData, isOnboardingHidden } from "@/lib/guidance-data";
import { MOCK_LABELS, type MockType } from "@/lib/prompts";
import { LEVEL_LABELS } from "@/lib/rubric";

const LOOP = [
  { step: "Learn", what: "Flashcards keep platform fundamentals fresh.", href: "/flashcards" },
  {
    step: "Practice",
    what: "Write stories, design systems, solve coding problems and review PRs.",
    href: "/system-design",
  },
  { step: "Rehearse", what: "Mock interviews with a strict AI interviewer and a rubric grade.", href: "/mock" },
];

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div>
          <h1 className="page-title">Staff Platform Prep</h1>
          <p className="muted mt-1 text-sm">
            Everything you need to prepare for Staff Software Engineer, Platform Engineering
            interviews, in one loop:
          </p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-3">
          {LOOP.map((l, i) => (
            <li key={l.step}>
              <Link href={l.href} className="card block h-full p-4 hover:border-accent">
                <span className="text-xs font-semibold text-accent">
                  {i + 1}. {l.step}
                </span>
                <span className="mt-1 block text-sm">{l.what}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <Suspense fallback={<Loading label="Working out what to do next…" />}>
        <Guidance />
      </Suspense>
      <Suspense fallback={<Loading />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Guidance() {
  await connection();
  const [data, hidden] = await Promise.all([getGuidanceData(), isOnboardingHidden()]);
  const checklist = getChecklist(data);
  return (
    <div className="space-y-6">
      {!hidden && <GettingStarted steps={checklist} />}
      <TodayPlan items={getTodayPlan(data)} />
    </div>
  );
}

function Stat({ label, value, href, hint }: { label: string; value: string | number; href: string; hint?: string }) {
  return (
    <Link href={href} className="card block hover:border-accent">
      <div className="muted text-sm">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="muted mt-1 text-xs">{hint}</div>}
    </Link>
  );
}

async function Dashboard() {
  await connection();
  const d = await getDashboard();
  const maxDay = Math.max(1, ...d.heatmap.map((h) => h.count));
  const gaps = d.coverage.filter((c) => c.count === 0);

  const hidden = await isOnboardingHidden();
  const showOnboarding = setOnboardingHidden.bind(null, false);

  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-6">
        <h2 className="text-lg font-semibold">Your progress</h2>
        {hidden && (
          <form action={showOnboarding}>
            <button className="muted text-xs hover:text-text">Show getting started</button>
          </form>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Flashcards due" value={d.dueCards} href="/flashcards/review" hint={`${d.newCards} not yet seen`} />
        <Stat label="Review streak" value={`${d.streak} day${d.streak === 1 ? "" : "s"}`} href="/flashcards" hint={`${d.reviewsLast30} reviews in 30 days`} />
        <Stat
          label="Problems solved"
          value={`${d.solvedGo + d.solvedPython}/${d.totalProblems * 2}`}
          href="/coding"
          hint={`Go ${d.solvedGo} · Python ${d.solvedPython}`}
        />
        <Stat label="Stories" value={d.storyCount} href="/stories" hint={gaps.length ? `${gaps.length} competencies uncovered` : "All competencies covered"} />
      </div>

      <section className="card">
        <h2 className="font-semibold">Flashcard activity (30 days)</h2>
        <div className="mt-3 flex gap-1" role="img" aria-label="Reviews per day over the last 30 days">
          {d.heatmap.map((h) => (
            <div
              key={h.day}
              title={`${h.day}: ${h.count} review${h.count === 1 ? "" : "s"}`}
              className="h-8 flex-1 rounded-sm"
              style={{
                background: h.count === 0 ? "var(--surface-2)" : "var(--accent)",
                opacity: h.count === 0 ? 1 : 0.25 + 0.75 * (h.count / maxDay),
              }}
            />
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent mock interviews</h2>
            <Link href="/mock" className="text-sm text-accent">
              Start one
            </Link>
          </div>
          {d.mocks.length === 0 ? (
            <div className="mt-3 space-y-2 text-sm">
              <p className="muted">No graded mocks yet. A behavioral mock is the easiest place to start.</p>
              <Link href="/mock?type=behavioral" className="btn">
                Start a behavioral mock
              </Link>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {d.mocks.map((m) => (
                <li key={m.id}>
                  <Link href={`/mock/${m.id}`} className="flex justify-between gap-3 py-2 hover:text-accent">
                    <span>
                      {MOCK_LABELS[m.type as MockType] ?? m.type}
                      {m.subject && <span className="muted"> · {m.subject}</span>}
                    </span>
                    <span className="muted shrink-0">
                      {LEVEL_LABELS[m.level]} · {m.average.toFixed(1)}/4
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="font-semibold">Coding pass rate by topic</h2>
          {d.tagStats.length === 0 ? (
            <div className="mt-3 space-y-2 text-sm">
              <p className="muted">Submit a solution to see where you&apos;re strong and weak.</p>
              <Link href="/coding/merge-windows" className="btn">
                Try the warm-up problem
              </Link>
            </div>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {d.tagStats.map((t) => (
                <li key={t.tag} className="space-y-1">
                  <div className="flex justify-between">
                    <span>{t.tag}</span>
                    <span className="muted">
                      {t.passed}/{t.total} submissions passed
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className={`h-full ${t.rate >= 0.75 ? "bg-good" : t.rate >= 0.4 ? "bg-warn" : "bg-bad"}`}
                      style={{ width: `${Math.max(4, t.rate * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Behavioral coverage</h2>
          <Link href="/stories" className="text-sm text-accent">
            Story bank
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {d.coverage.map((c) => (
            <span key={c.id} className={`chip ${c.count === 0 ? "text-bad" : c.count === 1 ? "text-warn" : "text-good"}`}>
              {c.title}: {c.count}
            </span>
          ))}
        </div>
        <p className="muted mt-3 text-xs">
          {d.designAttempts} solo system design attempt{d.designAttempts === 1 ? "" : "s"} so far.{" "}
          <Link href="/system-design" className="text-accent">
            Practice system design
          </Link>
        </p>
      </section>
    </div>
  );
}
