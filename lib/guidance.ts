import { MOCK_LABELS, MOCK_TYPES, type MockType } from "./prompts";

// What to do next: the first-run checklist and the daily plan. Both are pure
// functions over a snapshot of the user's data (see getGuidanceData in
// lib/guidance-data.ts) so they're easy to test.

export interface GuidanceData {
  now: Date;
  reviewCount: number;
  storyCount: number;
  designAttemptCount: number;
  solvedSubmitCount: number;
  reviewAttemptCount: number;
  gradedMockCount: number;
  dueCards: number;
  unseenCards: number;
  competencies: { id: string; title: string; count: number }[];
  problems: {
    slug: string;
    title: string;
    difficulty: string;
    timeLimitMin: number;
    tags: string[];
    solved: { go: boolean; python: boolean };
  }[];
  /** Pass rate of coding submissions per tag, only tags with submissions. */
  tagRates: { tag: string; rate: number; total: number }[];
  lastMockByType: Partial<Record<MockType, Date>>;
  scenarios: { id: string; title: string; attempts: number }[];
}

/** A link, or the special action that creates a new story and opens it. */
export type Target = { href: string } | { action: "create-story" };

export interface ChecklistStep {
  id: string;
  title: string;
  why: string;
  done: boolean;
  target: Target;
}

export interface PlanItem {
  id: string;
  title: string;
  reason: string;
  minutes: number;
  target: Target;
}

export const FIRST_PROBLEM = "merge-windows";
export const FIRST_SCENARIO = "internal-developer-platform";
export const FIRST_REVIEW = "deploy-webhook";
const DIFFICULTY_ORDER = ["warm-up", "medium", "hard"];
const DAY_MS = 24 * 60 * 60 * 1000;
const MOCK_STALE_DAYS = 3;

export function getChecklist(d: GuidanceData): ChecklistStep[] {
  return [
    {
      id: "flashcards",
      title: "Review 10 flashcards",
      why: "Deep-dive rounds probe fundamentals; a few minutes a day keeps them fresh.",
      done: d.reviewCount >= 10,
      target: { href: "/flashcards/review" },
    },
    {
      id: "story",
      title: "Write your first STAR story",
      why: "Staff behavioral rounds are won with prepared stories that show scope and influence.",
      done: d.storyCount >= 1,
      target: { action: "create-story" },
    },
    {
      id: "design",
      title: "Practice a system design problem",
      why: "Platform loops almost always include a design round; practice against the clock.",
      done: d.designAttemptCount >= 1,
      target: { href: `/system-design/${FIRST_SCENARIO}` },
    },
    {
      id: "coding",
      title: "Solve a coding problem",
      why: "Start with a warm-up to learn how Run and Submit work.",
      done: d.solvedSubmitCount >= 1,
      target: { href: `/coding/${FIRST_PROBLEM}` },
    },
    {
      id: "review",
      title: "Try a code review",
      why: "Staff candidates are often asked to review a PR and spot what matters most.",
      done: d.reviewAttemptCount >= 1,
      target: { href: `/review/${FIRST_REVIEW}` },
    },
    {
      id: "mock",
      title: "Finish a mock interview",
      why: "Rehearse out loud with a strict interviewer and get a rubric grade.",
      done: d.gradedMockCount >= 1,
      target: { href: "/mock?type=behavioral" },
    },
  ];
}

export function getTodayPlan(d: GuidanceData): PlanItem[] {
  const items: PlanItem[] = [];

  // 1. Flashcards: due reviews first, otherwise new cards.
  if (d.dueCards > 0) {
    items.push({
      id: "flashcards-due",
      title: `Review ${d.dueCards} due flashcard${d.dueCards === 1 ? "" : "s"}`,
      reason: "Reviewing on the day they're due is what makes spaced repetition work.",
      minutes: Math.max(1, Math.ceil((d.dueCards * 20) / 60)),
      target: { href: "/flashcards/review" },
    });
  } else if (d.unseenCards > 0) {
    items.push({
      id: "flashcards-new",
      title: "Learn 10 new flashcards",
      reason: `${d.unseenCards} cards you haven't seen yet.`,
      minutes: 5,
      target: { href: "/flashcards/review" },
    });
  }

  // 2. Behavioral: the least-covered competency, until each has two stories.
  const weakest = [...d.competencies].sort((a, b) => a.count - b.count)[0];
  if (weakest && weakest.count < 2) {
    items.push({
      id: "story",
      title: `Write a story for "${weakest.title}"`,
      reason:
        weakest.count === 0
          ? "You have no story for this competency yet."
          : "One story isn't enough; interviewers often ask for a second example.",
      minutes: 20,
      target: { action: "create-story" },
    });
  }

  // 3. Coding: next unsolved problem in the weaker language, favoring the weakest topic.
  const coding = nextProblem(d);
  if (coding) {
    items.push({
      id: "coding",
      title: `Solve "${coding.problem.title}" in ${coding.language === "go" ? "Go" : "Python"}`,
      reason: coding.reason,
      minutes: coding.problem.timeLimitMin,
      target: { href: `/coding/${coding.problem.slug}` },
    });
  }

  // 4. Rehearse: a mock if none recently, otherwise a solo design problem.
  const lastMock = Math.max(0, ...Object.values(d.lastMockByType).map((t) => t?.getTime() ?? 0));
  const mockStale = lastMock === 0 || d.now.getTime() - lastMock > MOCK_STALE_DAYS * DAY_MS;
  const scenario = [...d.scenarios].sort((a, b) => a.attempts - b.attempts)[0];
  if (mockStale) {
    const type = leastRecentMockType(d);
    const href =
      type === "system-design" && scenario
        ? `/mock?type=system-design&scenario=${scenario.id}`
        : `/mock?type=${type}`;
    items.push({
      id: "mock",
      title: `Do a ${MOCK_LABELS[type].toLowerCase()} mock interview`,
      reason: lastMock === 0 ? "You haven't done a mock yet." : `No mock interview in the last ${MOCK_STALE_DAYS} days.`,
      minutes: type === "deep-dive" ? 30 : 45,
      target: { href },
    });
  } else if (scenario) {
    items.push({
      id: "design",
      title: `Practice "${scenario.title}"`,
      reason: scenario.attempts === 0 ? "A system design problem you haven't tried." : "Your least-practiced design problem.",
      minutes: 45,
      target: { href: `/system-design/${scenario.id}` },
    });
  }

  if (items.length === 0) {
    items.push({
      id: "stretch",
      title: "You're caught up. Run a full mock interview",
      reason: "Everything else is done for today; rehearsal is the best use of extra time.",
      minutes: 45,
      target: { href: "/mock" },
    });
  }
  return items.slice(0, 4);
}

function nextProblem(d: GuidanceData) {
  const solvedGo = d.problems.filter((p) => p.solved.go).length;
  const solvedPy = d.problems.filter((p) => p.solved.python).length;
  // Prefer the language with fewer solves, but fall back to the other if it's complete.
  const order: ("go" | "python")[] = solvedPy < solvedGo ? ["python", "go"] : ["go", "python"];
  const weakTag = [...d.tagRates].filter((t) => t.rate < 1).sort((a, b) => a.rate - b.rate)[0];

  for (const language of order) {
    const unsolved = d.problems
      .filter((p) => !p.solved[language])
      .sort(
        (a, b) =>
          DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty) ||
          a.title.localeCompare(b.title),
      );
    if (unsolved.length === 0) continue;
    const onWeakTag = weakTag && unsolved.find((p) => p.tags.includes(weakTag.tag));
    if (onWeakTag) {
      return {
        problem: onWeakTag,
        language,
        reason: `"${weakTag.tag}" is your weakest topic (${Math.round(weakTag.rate * 100)}% of submissions pass).`,
      };
    }
    const problem = unsolved[0];
    return {
      problem,
      language,
      reason:
        solvedGo + solvedPy === 0
          ? "Start with the easiest problem to learn how Run and Submit work."
          : `Next ${problem.difficulty} problem you haven't solved in ${language === "go" ? "Go" : "Python"}.`,
    };
  }
  return null;
}

function leastRecentMockType(d: GuidanceData): MockType {
  // Behavioral first for a new user: it needs no setup and covers the most ground.
  const order: MockType[] = ["behavioral", ...MOCK_TYPES.filter((t) => t !== "behavioral")];
  return order.reduce((best, t) => {
    const a = d.lastMockByType[t]?.getTime() ?? 0;
    const b = d.lastMockByType[best]?.getTime() ?? 0;
    return a < b ? t : best;
  }, order[0]);
}
