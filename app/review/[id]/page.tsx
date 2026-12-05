import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { loadReviewExercise } from "@/lib/content";
import { ReviewExercise } from "./review-exercise";
import { HowItWorks } from "@/components/how-it-works";

export default function ReviewPage({ params }: PageProps<"/review/[id]">) {
  return (
    <div className="space-y-4">
      <Link href="/review" className="muted text-sm hover:text-text">
        ← All reviews
      </Link>
      <HowItWorks page="code-review-exercise" />
      <Suspense fallback={<Loading />}>
        <Review params={params} />
      </Suspense>
    </div>
  );
}

async function Review({ params }: { params: PageProps<"/review/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const exercise = loadReviewExercise(id);
  if (!exercise) notFound();
  // Planted issues stay on the server until the review is graded.
  return (
    <ReviewExercise
      exercise={{
        id: exercise.id,
        title: exercise.title,
        language: exercise.language,
        description: exercise.description,
        diff: exercise.diff,
      }}
      plantedCount={exercise.plantedIssues.length}
    />
  );
}
