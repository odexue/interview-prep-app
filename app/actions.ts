"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { ONBOARDING_HIDDEN } from "@/lib/guidance-data";

export async function setOnboardingHidden(hidden: boolean) {
  await db.appSetting.upsert({
    where: { key: ONBOARDING_HIDDEN },
    create: { key: ONBOARDING_HIDDEN, value: String(hidden) },
    update: { value: String(hidden) },
  });
  refresh();
}
