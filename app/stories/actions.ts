"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { loadCompetencies } from "@/lib/content";
import { db } from "@/lib/db";

export async function createStory() {
  const story = await db.story.create({ data: { title: "Untitled story" } });
  redirect(`/stories/${story.id}`);
}

const StoryInput = z.object({
  title: z.string().trim().min(1).max(200),
  situation: z.string().max(5000),
  task: z.string().max(5000),
  action: z.string().max(10000),
  result: z.string().max(5000),
  metrics: z.string().max(2000),
  competencies: z.array(z.string()),
});
export type StoryInput = z.infer<typeof StoryInput>;

export async function saveStory(id: number, input: StoryInput) {
  const data = StoryInput.parse(input);
  const known = new Set(loadCompetencies().map((c) => c.id));
  data.competencies = data.competencies.filter((c) => known.has(c));
  await db.story.update({ where: { id }, data });
  refresh();
}

export async function deleteStory(id: number) {
  await db.story.delete({ where: { id } });
  redirect("/stories");
}
