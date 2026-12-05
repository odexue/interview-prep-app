import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { db } from "@/lib/db";
import { HowItWorks } from "@/components/how-it-works";

const DIFFICULTY_ORDER = ["warm-up", "medium", "hard"];

export default function CodingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Coding practice</h1>
        <p className="muted mt-1 text-sm">
          Platform-flavored problems in Go and Python. <strong>Run tests</strong> runs the visible
          tests; <strong>Submit</strong> adds hidden edge-case tests. Code runs in a Docker sandbox when
          Docker is running.
        </p>
      </div>
      <HowItWorks page="coding" />
      <Suspense fallback={<Loading />}>
        <ProblemList />
      </Suspense>
    </div>
  );
}

async function ProblemList() {
  await connection();
  const problems = await db.problem.findMany({
    include: { attempts: { where: { kind: "submit" }, select: { language: true, passed: true } } },
  });
  problems.sort(
    (a, b) =>
      DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty) || a.title.localeCompare(b.title),
  );

  if (problems.length === 0) {
    return <p className="card muted text-sm">No problems seeded yet. Run `npm run db:seed`.</p>;
  }

  return (
    <div className="card divide-y divide-border p-0">
      {problems.map((p) => {
        const solved = (lang: string) => p.attempts.some((a) => a.language === lang && a.passed);
        return (
          <Link
            key={p.slug}
            href={`/coding/${p.slug}`}
            className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm hover:bg-surface-2"
          >
            <span className="font-medium">{p.title}</span>
            <span className="chip">{p.difficulty}</span>
            {(p.tags as string[]).slice(0, 3).map((t) => (
              <span key={t} className="muted hidden text-xs sm:inline">
                {t}
              </span>
            ))}
            <span className="ml-auto flex gap-2 text-xs">
              <span className={solved("go") ? "text-good" : "muted"}>Go {solved("go") ? "✓" : "·"}</span>
              <span className={solved("python") ? "text-good" : "muted"}>Python {solved("python") ? "✓" : "·"}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
