import { loadCompetencies } from "./content";
import { db } from "./db";
import { averageScore, type Grade } from "./rubric";

const DAY_MS = 24 * 60 * 60 * 1000;

function dayKey(d: Date): string {
  // Local calendar day, so the heatmap matches the user's days.
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function getDashboard() {
  const now = new Date();
  const since = new Date(now.getTime() - 30 * DAY_MS);

  const [dueCards, newCards, reviews, mocks, stories, attempts, designAttempts] = await Promise.all([
    db.card.count({ where: { state: { dueAt: { lte: now } } } }),
    db.card.count({ where: { state: null } }),
    db.reviewLog.findMany({ where: { reviewedAt: { gte: since } }, select: { reviewedAt: true } }),
    db.mockSession.findMany({
      where: { status: "graded" },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { scenario: { select: { title: true } }, problem: { select: { title: true } } },
    }),
    db.story.findMany({ select: { competencies: true } }),
    db.codeAttempt.findMany({
      where: { kind: "submit" },
      select: { problemSlug: true, language: true, passed: true, problem: { select: { tags: true } } },
    }),
    db.designAttempt.count(),
  ]);

  // Review activity per day for the last 30 days, oldest first.
  const perDay = new Map<string, number>();
  for (const r of reviews) perDay.set(dayKey(r.reviewedAt), (perDay.get(dayKey(r.reviewedAt)) ?? 0) + 1);
  const heatmap = Array.from({ length: 30 }, (_, i) => {
    // Step by calendar day, not 24h: across a DST change, 24h steps can land twice on one day.
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29 - i), 12);
    return { day: dayKey(d), count: perDay.get(dayKey(d)) ?? 0 };
  });
  let streak = 0;
  for (let i = heatmap.length - 1; i >= 0; i--) {
    if (heatmap[i].count > 0) streak++;
    else if (i !== heatmap.length - 1) break; // today not done yet doesn't break the streak
  }

  const coverage = loadCompetencies().map((c) => ({
    id: c.id,
    title: c.title,
    count: stories.filter((s) => ((s.competencies as string[]) ?? []).includes(c.id)).length,
  }));

  // Problems solved per language, and pass rate of submissions per tag.
  const solved = { go: new Set<string>(), python: new Set<string>() };
  const byTag = new Map<string, { passed: number; total: number }>();
  for (const a of attempts) {
    if (a.passed && (a.language === "go" || a.language === "python")) solved[a.language].add(a.problemSlug);
    for (const tag of (a.problem.tags as string[]) ?? []) {
      const t = byTag.get(tag) ?? { passed: 0, total: 0 };
      t.total++;
      if (a.passed) t.passed++;
      byTag.set(tag, t);
    }
  }
  const tagStats = [...byTag.entries()]
    .map(([tag, s]) => ({ tag, ...s, rate: s.passed / s.total }))
    .sort((a, b) => a.rate - b.rate || b.total - a.total)
    .slice(0, 8);

  return {
    dueCards,
    newCards,
    reviewsLast30: reviews.length,
    heatmap,
    streak,
    mocks: mocks.map((m) => {
      const grade = m.grade as Grade;
      return {
        id: m.id,
        type: m.type,
        subject: m.scenario?.title ?? m.problem?.title ?? null,
        level: grade.overallLevel,
        average: averageScore(grade),
        date: m.updatedAt,
      };
    }),
    coverage,
    storyCount: stories.length,
    solvedGo: solved.go.size,
    solvedPython: solved.python.size,
    totalProblems: await db.problem.count(),
    tagStats,
    designAttempts,
  };
}
