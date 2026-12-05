import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { getBackendStatus } from "@/lib/ai";
import { db } from "@/lib/db";
import { MOCK_LABELS, type MockType } from "@/lib/prompts";
import { averageScore, LEVEL_LABELS, type Grade } from "@/lib/rubric";
import { StartForm } from "./start-form";
import { HowItWorks } from "@/components/how-it-works";

export default function MockPage({ searchParams }: PageProps<"/mock">) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="page-title">Mock interview</h1>
        <p className="muted mt-1 text-sm">
          Claude plays a Staff-level interviewer: one question at a time, follow-ups, and a rubric
          grade at the end.
        </p>
      </div>
      <HowItWorks page="mock" />
      <Suspense fallback={<Loading />}>
        <Start searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <PastSessions />
      </Suspense>
    </div>
  );
}

async function Start({ searchParams }: { searchParams: PageProps<"/mock">["searchParams"] }) {
  await connection();
  const params = await searchParams;
  const [scenarios, problems, status] = await Promise.all([
    db.scenario.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
    db.problem.findMany({ orderBy: { title: "asc" }, select: { slug: true, title: true } }),
    getBackendStatus(),
  ]);

  return (
    <>
      {status.kind === "none" && <p className="card text-sm text-bad">{status.notice}</p>}
      {status.kind !== "none" && status.notice && <p className="card text-sm text-warn">{status.notice}</p>}
      <StartForm
        scenarios={scenarios}
        problems={problems}
        initial={{
          type: typeof params.type === "string" ? params.type : undefined,
          scenario: typeof params.scenario === "string" ? params.scenario : undefined,
          problem: typeof params.problem === "string" ? params.problem : undefined,
          language: typeof params.language === "string" ? params.language : undefined,
        }}
        disabled={status.kind === "none"}
        backendLabel={status.kind === "api" ? "Claude API" : "Claude CLI"}
      />
    </>
  );
}

async function PastSessions() {
  await connection();
  const sessions = await db.mockSession.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { scenario: { select: { title: true } }, problem: { select: { title: true } } },
  });
  if (sessions.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Past sessions</h2>
      <div className="card divide-y divide-border p-0">
        {sessions.map((s) => {
          const grade = s.grade as Grade | null;
          const turns = (s.transcript as unknown[]).length;
          return (
            <Link
              key={s.id}
              href={`/mock/${s.id}`}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm hover:bg-surface-2"
            >
              <span>
                <span className="font-medium">{MOCK_LABELS[s.type as MockType] ?? s.type}</span>
                {s.scenario && <span className="muted"> · {s.scenario.title}</span>}
                {s.problem && <span className="muted"> · {s.problem.title} ({s.language})</span>}
              </span>
              <span className="muted">
                {grade
                  ? `${LEVEL_LABELS[grade.overallLevel]} · ${averageScore(grade).toFixed(1)}/4`
                  : `${turns} message${turns === 1 ? "" : "s"}`}
                {" · "}
                {s.createdAt.toLocaleDateString()}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
