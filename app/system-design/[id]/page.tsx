import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { Scorecard } from "@/components/scorecard";
import { db } from "@/lib/db";
import type { Grade } from "@/lib/rubric";
import { Practice } from "./practice";

export default function ScenarioPage({ params }: PageProps<"/system-design/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/system-design" className="muted text-sm hover:text-text">
        ← All problems
      </Link>
      <Suspense fallback={<Loading />}>
        <Scenario params={params} />
      </Suspense>
    </div>
  );
}

async function Scenario({ params }: { params: PageProps<"/system-design/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const scenario = await db.scenario.findUnique({
    where: { id },
    include: { attempts: { orderBy: { createdAt: "desc" }, take: 10 } },
  });
  if (!scenario) notFound();

  return (
    <div className="space-y-8">
      <Practice
        scenario={{
          id: scenario.id,
          title: scenario.title,
          prompt: scenario.prompt,
          difficulty: scenario.difficulty,
          focusAreas: scenario.focusAreas as string[],
          hints: scenario.hints as string[],
        }}
      />

      {scenario.attempts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Past attempts</h2>
          {scenario.attempts.map((a) => (
            <details key={a.id} className="card">
              <summary className="cursor-pointer text-sm">
                {a.createdAt.toLocaleString()} · {Math.round(a.durationSec / 60)} min
                {a.aiReview ? " · reviewed" : ""}
              </summary>
              <pre className="mt-3 whitespace-pre-wrap font-sans text-sm">{a.notes}</pre>
              {a.aiReview ? (
                <div className="mt-4">
                  <Scorecard grade={a.aiReview as Grade} title="AI review" />
                </div>
              ) : null}
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
