import {
  LANGUAGES,
  listProblemSlugs,
  loadProblemMeta,
  loadProblemStatement,
  readProblemFile,
  type Language,
} from "./content";
import { db } from "./db";

export interface WorkspaceProblem {
  slug: string;
  title: string;
  difficulty: string;
  tags: string[];
  timeLimitMin: number;
  statement: string;
  starters: Record<Language, string>;
  visibleTests: Record<Language, string>;
  drafts: Partial<Record<Language, string>>;
}

/** Everything the editor page needs. Hidden tests and references never leave the server. */
export async function loadWorkspaceProblem(slug: string): Promise<WorkspaceProblem | null> {
  if (!listProblemSlugs().includes(slug)) return null;
  const meta = loadProblemMeta(slug);
  const drafts = await db.codeDraft.findMany({ where: { problemSlug: slug } });

  const byLang = <T,>(fn: (l: Language) => T) =>
    Object.fromEntries(LANGUAGES.map((l) => [l, fn(l)])) as Record<Language, T>;

  return {
    slug,
    title: meta.title,
    difficulty: meta.difficulty,
    tags: meta.tags,
    timeLimitMin: meta.timeLimitMin,
    statement: loadProblemStatement(slug),
    starters: byLang((l) => readProblemFile(slug, l, "starter")),
    visibleTests: byLang((l) => readProblemFile(slug, l, "visibleTests")),
    drafts: Object.fromEntries(drafts.map((d) => [d.language, d.code])),
  };
}
