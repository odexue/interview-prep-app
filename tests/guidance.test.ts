import { describe, expect, it } from "vitest";
import { getChecklist, getTodayPlan, type GuidanceData } from "@/lib/guidance";

const NOW = new Date("2026-06-01T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

function problem(slug: string, difficulty: string, tags: string[] = [], solved = { go: false, python: false }) {
  return { slug, title: slug, difficulty, timeLimitMin: 30, tags, solved };
}

function fresh(overrides: Partial<GuidanceData> = {}): GuidanceData {
  return {
    now: NOW,
    reviewCount: 0,
    storyCount: 0,
    designAttemptCount: 0,
    solvedSubmitCount: 0,
    reviewAttemptCount: 0,
    gradedMockCount: 0,
    dueCards: 0,
    unseenCards: 160,
    competencies: [
      { id: "strategy", title: "Technical strategy", count: 0 },
      { id: "influence", title: "Influence without authority", count: 0 },
    ],
    problems: [problem("lru", "medium", ["caching"]), problem("merge", "warm-up", ["intervals"])],
    tagRates: [],
    lastMockByType: {},
    scenarios: [
      { id: "idp", title: "IDP", attempts: 1 },
      { id: "k8s", title: "K8s", attempts: 0 },
    ],
    ...overrides,
  };
}

describe("getChecklist", () => {
  it("starts with nothing done", () => {
    expect(getChecklist(fresh()).every((s) => !s.done)).toBe(true);
  });

  it("ticks steps from the data", () => {
    const steps = getChecklist(
      fresh({ reviewCount: 10, storyCount: 1, designAttemptCount: 0, solvedSubmitCount: 2, reviewAttemptCount: 1, gradedMockCount: 1 }),
    );
    const done = Object.fromEntries(steps.map((s) => [s.id, s.done]));
    expect(done).toEqual({ flashcards: true, story: true, design: false, coding: true, review: true, mock: true });
  });

  it("needs 10 reviews, not 9", () => {
    expect(getChecklist(fresh({ reviewCount: 9 }))[0].done).toBe(false);
  });
});

describe("getTodayPlan", () => {
  it("gives a new user one item per area in priority order", () => {
    const plan = getTodayPlan(fresh());
    expect(plan.map((p) => p.id)).toEqual(["flashcards-new", "story", "coding", "mock"]);
    expect(plan[2].title).toContain("merge"); // easiest problem first
    expect(plan[2].title).toContain("Go");
    expect(plan[3].title).toMatch(/behavioral/i);
  });

  it("prefers due cards over new cards", () => {
    const plan = getTodayPlan(fresh({ dueCards: 12 }));
    expect(plan[0]).toMatchObject({ id: "flashcards-due", minutes: 4 });
    expect(plan[0].title).toBe("Review 12 due flashcards");
  });

  it("suggests the least-covered competency until each has two stories", () => {
    const plan = getTodayPlan(
      fresh({
        competencies: [
          { id: "strategy", title: "Technical strategy", count: 2 },
          { id: "influence", title: "Influence without authority", count: 1 },
        ],
      }),
    );
    expect(plan.find((p) => p.id === "story")?.title).toContain("Influence without authority");

    const covered = getTodayPlan(
      fresh({ competencies: [{ id: "strategy", title: "Technical strategy", count: 2 }] }),
    );
    expect(covered.some((p) => p.id === "story")).toBe(false);
  });

  it("picks the next problem in the language with fewer solves", () => {
    const plan = getTodayPlan(
      fresh({
        problems: [
          problem("merge", "warm-up", [], { go: true, python: false }),
          problem("lru", "medium", [], { go: true, python: false }),
        ],
      }),
    );
    const coding = plan.find((p) => p.id === "coding")!;
    expect(coding.title).toBe('Solve "merge" in Python');
  });

  it("targets the weakest topic when there's submission history", () => {
    const plan = getTodayPlan(
      fresh({
        problems: [problem("merge", "warm-up", ["intervals"]), problem("lru", "medium", ["caching"])],
        tagRates: [
          { tag: "intervals", rate: 0.9, total: 10 },
          { tag: "caching", rate: 0.2, total: 5 },
        ],
      }),
    );
    const coding = plan.find((p) => p.id === "coding")!;
    expect(coding.title).toContain("lru");
    expect(coding.reason).toContain("caching");
  });

  it("suggests a design problem instead of a mock when a mock was done recently", () => {
    const plan = getTodayPlan(fresh({ lastMockByType: { behavioral: new Date(NOW.getTime() - DAY) } }));
    const last = plan[plan.length - 1];
    expect(last.id).toBe("design");
    expect(last.title).toContain("K8s"); // fewest attempts
  });

  it("suggests the least recently done mock type when mocks are stale", () => {
    const old = new Date(NOW.getTime() - 10 * DAY);
    const plan = getTodayPlan(
      fresh({
        lastMockByType: { behavioral: old, "system-design": old, coding: old, "deep-dive": new Date(NOW.getTime() - 20 * DAY) },
      }),
    );
    expect(plan.find((p) => p.id === "mock")?.target).toEqual({ href: "/mock?type=deep-dive" });
  });

  it("shows a stretch item when everything is done", () => {
    const plan = getTodayPlan(
      fresh({
        unseenCards: 0,
        competencies: [{ id: "strategy", title: "Technical strategy", count: 3 }],
        problems: [problem("merge", "warm-up", [], { go: true, python: true })],
        lastMockByType: { behavioral: NOW },
        scenarios: [],
      }),
    );
    expect(plan.map((p) => p.id)).toEqual(["stretch"]);
  });
});
