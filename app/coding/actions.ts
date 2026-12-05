"use server";

import { LANGUAGES, listProblemSlugs, type Language } from "@/lib/content";
import { db } from "@/lib/db";

export async function saveDraft(slug: string, language: Language, code: string) {
  if (!listProblemSlugs().includes(slug) || !LANGUAGES.includes(language) || code.length > 100_000) {
    throw new Error("Invalid draft");
  }
  await db.codeDraft.upsert({
    where: { problemSlug_language: { problemSlug: slug, language } },
    create: { problemSlug: slug, language, code },
    update: { code },
  });
}

export async function resetDraft(slug: string, language: Language) {
  await db.codeDraft.deleteMany({ where: { problemSlug: slug, language } });
}
