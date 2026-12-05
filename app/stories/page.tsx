import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { loadCompetencies } from "@/lib/content";
import { db } from "@/lib/db";
import { createStory } from "./actions";
import { HowItWorks } from "@/components/how-it-works";

export default function StoriesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Story bank</h1>
          <p className="muted mt-1 text-sm">
            Write each story once in STAR form, tag the competencies it shows, and get feedback.
            Aim for at least two stories per competency.
          </p>
        </div>
        <form action={createStory}>
          <button className="btn btn-primary">New story</button>
        </form>
      </div>
      <HowItWorks page="stories" />
      <Suspense fallback={<Loading />}>
        <StoryBank />
      </Suspense>
    </div>
  );
}

async function StoryBank() {
  await connection();
  const competencies = loadCompetencies();
  const stories = await db.story.findMany({ orderBy: { updatedAt: "desc" } });
  const tagged = stories.map((s) => ({ ...s, tags: (s.competencies as string[]) ?? [] }));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <section className="space-y-3">
        {tagged.length === 0 && (
          <div className="card muted text-sm">
            No stories yet. Start with your biggest cross-team project or your worst incident.
          </div>
        )}
        {tagged.map((s) => (
          <Link key={s.id} href={`/stories/${s.id}`} className="card block hover:border-accent">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold">{s.title}</h2>
              {s.aiFeedback ? <span className="chip">reviewed</span> : null}
            </div>
            {s.result && <p className="muted mt-1 line-clamp-2 text-sm">{s.result}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.tags.map((t) => (
                <span key={t} className="chip">
                  {competencies.find((c) => c.id === t)?.title ?? t}
                </span>
              ))}
            </div>
          </Link>
        ))}
      </section>

      <aside className="card h-fit">
        <h2 className="font-semibold">Competency coverage</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {competencies.map((c) => {
            const count = tagged.filter((s) => s.tags.includes(c.id)).length;
            const tone = count === 0 ? "text-bad" : count === 1 ? "text-warn" : "text-good";
            return (
              <li key={c.id} className="flex justify-between gap-2">
                <span>{c.title}</span>
                <span className={`font-medium ${tone}`}>{count === 0 ? "none" : count}</span>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
