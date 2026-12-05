"use server";

import { db } from "@/lib/db";
import { initialState, schedule, type Rating } from "@/lib/srs";

export async function rateCard(cardId: string, rating: Rating) {
  if (![0, 1, 2, 3].includes(rating)) throw new Error("Invalid rating");
  const now = new Date();
  const existing = await db.cardState.findUnique({ where: { cardId } });
  const next = schedule(existing ?? initialState(now), rating, now);

  await db.$transaction([
    db.cardState.upsert({
      where: { cardId },
      create: { cardId, ...next },
      update: next,
    }),
    db.reviewLog.create({ data: { cardId, rating } }),
  ]);
  return { dueAt: next.dueAt.toISOString(), intervalDays: next.intervalDays };
}
