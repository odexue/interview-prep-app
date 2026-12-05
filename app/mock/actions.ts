"use server";

import { redirect } from "next/navigation";
import { getBackendStatus } from "@/lib/ai";
import { LANGUAGES, listProblemSlugs } from "@/lib/content";
import { db } from "@/lib/db";
import { HINT_LEVELS, MOCK_TYPES } from "@/lib/prompts";

export async function startMock(formData: FormData) {
  const type = String(formData.get("type"));
  if (!(MOCK_TYPES as readonly string[]).includes(type)) throw new Error("Unknown mock type");

  const status = await getBackendStatus(true);
  if (status.kind === "none") throw new Error(status.notice ?? "No AI backend available");

  const data: {
    type: string;
    backend: string;
    scenarioId?: string;
    problemSlug?: string;
    language?: string;
    hintLevel?: string;
  } = { type, backend: status.kind };

  if (type === "system-design") {
    const scenarioId = String(formData.get("scenario") ?? "");
    const scenario = await db.scenario.findUnique({ where: { id: scenarioId } });
    if (!scenario) throw new Error("Pick a problem");
    data.scenarioId = scenario.id;
  }
  if (type === "coding") {
    const slug = String(formData.get("problem") ?? "");
    if (!listProblemSlugs().includes(slug)) throw new Error("Pick a coding problem");
    const language = String(formData.get("language") ?? "go");
    const hintLevel = String(formData.get("hintLevel") ?? "light");
    if (!(LANGUAGES as readonly string[]).includes(language)) throw new Error("Unknown language");
    if (!(HINT_LEVELS as readonly string[]).includes(hintLevel)) throw new Error("Unknown hint level");
    Object.assign(data, { problemSlug: slug, language, hintLevel });
  }

  const session = await db.mockSession.create({ data });
  redirect(`/mock/${session.id}`);
}

export async function deleteMock(id: string) {
  await db.mockSession.delete({ where: { id } });
  redirect("/mock");
}
