import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

// Content lives in plain files under content/ so it can be edited by hand.
// These loaders validate it so a typo fails loudly at seed time.

const CONTENT_DIR = path.join(process.cwd(), "content");

const readJson = (file: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, file), "utf8"));

export const CompetencySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  staffSignals: z.array(z.string()),
  questions: z.array(z.string()),
});
export type Competency = z.infer<typeof CompetencySchema>;

export const ScenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  difficulty: z.string(),
  prompt: z.string(),
  focusAreas: z.array(z.string()),
  hints: z.array(z.string()),
});
export type ScenarioContent = z.infer<typeof ScenarioSchema>;

export const DeckSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  cards: z.array(
    z.object({ front: z.string(), back: z.string(), tags: z.array(z.string()) }),
  ),
});
export type DeckContent = z.infer<typeof DeckSchema>;

export const LANGUAGES = ["go", "python"] as const;
export type Language = (typeof LANGUAGES)[number];

export const ProblemMetaSchema = z.object({
  title: z.string(),
  difficulty: z.enum(["warm-up", "medium", "hard"]),
  tags: z.array(z.string()),
  timeLimitMin: z.number().int().positive(),
  hiddenTestThemes: z.array(z.string()),
});
export type ProblemMeta = z.infer<typeof ProblemMetaSchema>;

export const LANG_FILES = {
  go: {
    starter: "solution.go",
    visibleTests: "solution_test.go",
    hiddenTests: "hidden_test.go",
    reference: "reference.go",
  },
  python: {
    starter: "solution.py",
    visibleTests: "test_solution.py",
    hiddenTests: "test_hidden.py",
    reference: "reference.py",
  },
} as const satisfies Record<Language, Record<string, string>>;

export const ReviewExerciseSchema = z.object({
  id: z.string(),
  title: z.string(),
  language: z.enum(LANGUAGES),
  description: z.string(),
  diff: z.string(),
  plantedIssues: z.array(
    z.object({
      id: z.string(),
      line: z.number().int(),
      severity: z.enum(["critical", "major", "minor"]),
      summary: z.string(),
    }),
  ),
});
export type ReviewExercise = z.infer<typeof ReviewExerciseSchema>;

export function loadCompetencies(): Competency[] {
  return z.array(CompetencySchema).parse(readJson("competencies.json"));
}

export function loadScenarios(): ScenarioContent[] {
  return z.array(ScenarioSchema).parse(readJson("scenarios.json"));
}

export function loadDecks(): DeckContent[] {
  const dir = path.join(CONTENT_DIR, "flashcards");
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => DeckSchema.parse(readJson(path.join("flashcards", f))));
}

const PROBLEMS_DIR = path.join(CONTENT_DIR, "problems");

export function problemDir(slug: string): string {
  // Slugs come from URLs; only allow simple names so paths can't escape content/.
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`Invalid problem slug: ${slug}`);
  return path.join(PROBLEMS_DIR, slug);
}

export function listProblemSlugs(): string[] {
  if (!fs.existsSync(PROBLEMS_DIR)) return [];
  return fs
    .readdirSync(PROBLEMS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

export function loadProblemMeta(slug: string): ProblemMeta {
  const raw = fs.readFileSync(path.join(problemDir(slug), "meta.json"), "utf8");
  return ProblemMetaSchema.parse(JSON.parse(raw));
}

export function loadProblemStatement(slug: string): string {
  return fs.readFileSync(path.join(problemDir(slug), "problem.md"), "utf8");
}

export function readProblemFile(
  slug: string,
  language: Language,
  kind: keyof (typeof LANG_FILES)[Language],
): string {
  return fs.readFileSync(
    path.join(problemDir(slug), language, LANG_FILES[language][kind]),
    "utf8",
  );
}

export function loadReviewExercises(): ReviewExercise[] {
  const dir = path.join(CONTENT_DIR, "reviews");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => ReviewExerciseSchema.parse(readJson(path.join("reviews", f))));
}

export function loadReviewExercise(id: string): ReviewExercise | undefined {
  return loadReviewExercises().find((r) => r.id === id);
}
