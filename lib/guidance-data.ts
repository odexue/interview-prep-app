import { listProblemSlugs, loadCompetencies, loadProblemMeta } from "./content";
import { db } from "./db";
import type { GuidanceData } from "./guidance";
import { MOCK_TYPES, type MockType } from "./prompts";

/** Loads the snapshot that getChecklist and getTodayPlan work from. */
export async function getGuidanceData(): Promise<GuidanceData> {
  const now = new Date();
  const [
    reviewCount,
    stories,
    designAttemptCount,
    submits,
    reviewAttemptCount,
    gradedMockCount,
    dueCards,
    unseenCards,
    mocks,
    scenarios,
  ] = await Promise.all([
    db.reviewLog.count(),
    db.story.findMany({ select: { competencies: true } }),
    db.designAttempt.count(),
    db.codeAttempt.findMany({ where: { kind: "submit" }, select: { problemSlug: true, language: true, passed: true } }),
    db.reviewAttempt.count(),
    db.mockSession.count({ where: { status: "graded" } }),
    db.card.count({ where: { state: { dueAt: { lte: now } } } }),
    db.card.count({ where: { state: null } }),
    db.mockSession.groupBy({ by: ["type"], where: { status: "graded" }, _max: { updatedAt: true } }),
    db.scenario.findMany({ select: { id: true, title: true, _count: { select: { attempts: true } } }, orderBy: { title: "asc" } }),
  ]);

  const solved = (slug: string, language: string) =>
    submits.some((s) => s.problemSlug === slug && s.language === language && s.passed);
  const problems = listProblemSlugs().map((slug) => {
    const meta = loadProblemMeta(slug);
    return {
      slug,
      title: meta.title,
      difficulty: meta.difficulty,
      timeLimitMin: meta.timeLimitMin,
      tags: meta.tags,
      solved: { go: solved(slug, "go"), python: solved(slug, "python") },
    };
  });

  const byTag = new Map<string, { passed: number; total: number }>();
  for (const s of submits) {
    for (const tag of problems.find((p) => p.slug === s.problemSlug)?.tags ?? []) {
      const t = byTag.get(tag) ?? { passed: 0, total: 0 };
      t.total++;
      if (s.passed) t.passed++;
      byTag.set(tag, t);
    }
  }

  const lastMockByType: Partial<Record<MockType, Date>> = {};
  for (const m of mocks) {
    if ((MOCK_TYPES as readonly string[]).includes(m.type) && m._max.updatedAt) {
      lastMockByType[m.type as MockType] = m._max.updatedAt;
    }
  }

  return {
    now,
    reviewCount,
    storyCount: stories.length,
    designAttemptCount,
    solvedSubmitCount: submits.filter((s) => s.passed).length,
    reviewAttemptCount,
    gradedMockCount,
    dueCards,
    unseenCards,
    competencies: loadCompetencies().map((c) => ({
      id: c.id,
      title: c.title,
      count: stories.filter((s) => ((s.competencies as string[]) ?? []).includes(c.id)).length,
    })),
    problems,
    tagRates: [...byTag.entries()].map(([tag, t]) => ({ tag, rate: t.passed / t.total, total: t.total })),
    lastMockByType,
    scenarios: scenarios.map((s) => ({ id: s.id, title: s.title, attempts: s._count.attempts })),
  };
}

export const ONBOARDING_HIDDEN = "onboarding.hidden";

export async function isOnboardingHidden(): Promise<boolean> {
  const row = await db.appSetting.findUnique({ where: { key: ONBOARDING_HIDDEN } });
  return row?.value === "true";
}
