"use server";

import { z } from "zod";
import { db } from "@/lib/db";

const AttemptInput = z.object({
  scenarioId: z.string().min(1),
  notes: z.string().trim().min(1, "Write some notes first.").max(50_000),
  durationSec: z.number().int().min(0).max(24 * 3600),
});

export async function saveAttempt(input: z.infer<typeof AttemptInput>) {
  const data = AttemptInput.parse(input);
  const attempt = await db.designAttempt.create({ data });
  return { id: attempt.id };
}
