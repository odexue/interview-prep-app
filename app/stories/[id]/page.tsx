import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { loadCompetencies } from "@/lib/content";
import { db } from "@/lib/db";
import type { Grade } from "@/lib/rubric";
import { StoryEditor } from "./story-editor";
import { HowItWorks } from "@/components/how-it-works";

export default function StoryPage({ params }: PageProps<"/stories/[id]">) {
  return (
    <div className="space-y-6">
      <Link href="/stories" className="muted text-sm hover:text-text">
        ← Story bank
      </Link>
      <HowItWorks page="story-editor" />
      <Suspense fallback={<Loading />}>
        <Story params={params} />
      </Suspense>
    </div>
  );
}

async function Story({ params }: { params: PageProps<"/stories/[id]">["params"] }) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const story = await db.story.findUnique({ where: { id } });
  if (!story) notFound();

  return (
    <StoryEditor
      story={{
        id: story.id,
        title: story.title,
        situation: story.situation,
        task: story.task,
        action: story.action,
        result: story.result,
        metrics: story.metrics,
        competencies: (story.competencies as string[]) ?? [],
      }}
      feedback={(story.aiFeedback as Grade | null) ?? null}
      competencies={loadCompetencies().map((c) => ({ id: c.id, title: c.title }))}
    />
  );
}
