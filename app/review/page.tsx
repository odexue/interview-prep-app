import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { loadReviewExercises } from "@/lib/content";
import { db } from "@/lib/db";
import { LEVEL_LABELS, type ReviewGrade } from "@/lib/rubric";
import { HowItWorks } from "@/components/how-it-works";

export default function ReviewListPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Code review</h1>
        <p className="muted mt-1 text-sm">
          Realistic platform pull requests with planted problems. Comment on lines the way you would
          in a real review, then get graded on what you caught, false alarms, prioritization and tone.
        </p>
      </div>
      <HowItWorks page="code-review" />
      <Suspense fallback={<Loading />}>
        <ReviewList />
      </Suspense>
    </div>
  );
}

async function ReviewList() {
  await connection();
  const exercises = loadReviewExercises();
  const attempts = await db.reviewAttempt.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {exercises.map((r) => {
        const last = attempts.find((a) => a.reviewId === r.id);
        const grade = last?.grade as ReviewGrade | undefined;
        const caught = grade?.issues.filter((i) => i.caught).length;
        return (
          <Link key={r.id} href={`/review/${r.id}`} className="card block hover:border-accent">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-semibold">{r.title}</h2>
              <span className="chip shrink-0">{r.language === "go" ? "Go" : "Python"}</span>
            </div>
            <p className="muted mt-2 text-sm">{r.description}</p>
            <p className="mt-3 text-xs">
              {grade
                ? `Last attempt: caught ${caught}/${r.plantedIssues.length} · ${LEVEL_LABELS[grade.overallLevel]}`
                : `${r.plantedIssues.length} planted issues`}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
