import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { db } from "@/lib/db";
import { HowItWorks } from "@/components/how-it-works";

export default function SystemDesignPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">System design</h1>
        <p className="muted mt-1 text-sm">
          Platform-focused problems. Practice solo against a 45-minute timer and get an AI review of
          your notes, or run a live mock interview on the same problem.
        </p>
      </div>
      <HowItWorks page="system-design" />
      <Suspense fallback={<Loading />}>
        <ScenarioList />
      </Suspense>
    </div>
  );
}

async function ScenarioList() {
  await connection();
  const scenarios = await db.scenario.findMany({
    orderBy: { title: "asc" },
    include: { _count: { select: { attempts: true, mocks: true } } },
  });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {scenarios.map((s) => (
        <div key={s.id} className="card flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-semibold">{s.title}</h2>
            <span className="chip shrink-0">{s.difficulty}</span>
          </div>
          <p className="muted mt-2 line-clamp-3 flex-1 text-sm">{s.prompt}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <Link href={`/system-design/${s.id}`} className="btn btn-primary">
              Practice
            </Link>
            <Link href={`/mock?type=system-design&scenario=${s.id}`} className="btn">
              Mock interview
            </Link>
            <span className="muted ml-auto">
              {s._count.attempts} attempt{s._count.attempts === 1 ? "" : "s"} · {s._count.mocks} mock
              {s._count.mocks === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
