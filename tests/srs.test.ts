import { describe, expect, it } from "vitest";
import { initialState, MIN_EASE, schedule, type SrsState } from "@/lib/srs";

const NOW = new Date("2026-01-01T00:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

function after(state: SrsState, ...ratings: (0 | 1 | 2 | 3)[]): SrsState {
  return ratings.reduce((s, r) => schedule(s, r, NOW), state);
}

describe("schedule", () => {
  it("follows 1, 6, then interval x ease for Good", () => {
    const s1 = after(initialState(NOW), 2);
    expect(s1.intervalDays).toBe(1);
    const s2 = schedule(s1, 2, NOW);
    expect(s2.intervalDays).toBe(6);
    const s3 = schedule(s2, 2, NOW);
    expect(s3.intervalDays).toBe(15); // round(6 * 2.5)
    expect(s3.ease).toBe(2.5);
    expect(s3.reps).toBe(3);
    expect(s3.dueAt.getTime()).toBe(NOW.getTime() + 15 * DAY);
  });

  it("Again resets reps, counts a lapse, lowers ease, and is due in 10 minutes", () => {
    const s = after(initialState(NOW), 2, 2, 0);
    expect(s.reps).toBe(0);
    expect(s.lapses).toBe(1);
    expect(s.intervalDays).toBe(0);
    expect(s.ease).toBe(2.3);
    expect(s.dueAt.getTime()).toBe(NOW.getTime() + 10 * 60 * 1000);
  });

  it("never drops ease below the minimum", () => {
    const s = after(initialState(NOW), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    expect(s.ease).toBe(MIN_EASE);
  });

  it("Hard grows the interval slowly and lowers ease", () => {
    const base = after(initialState(NOW), 2, 2); // interval 6
    const hard = schedule(base, 1, NOW);
    expect(hard.intervalDays).toBe(7); // max(6 + 1, round(7.2))
    expect(hard.ease).toBe(2.35);
  });

  it("Easy schedules further out than Good and raises ease", () => {
    const base = after(initialState(NOW), 2, 2);
    const good = schedule(base, 2, NOW);
    const easy = schedule(base, 3, NOW);
    expect(easy.intervalDays).toBeGreaterThan(good.intervalDays);
    expect(easy.ease).toBe(2.65);
  });

  it("first-ever Hard or Easy still produces a future due date", () => {
    expect(schedule(initialState(NOW), 1, NOW).intervalDays).toBe(1);
    expect(schedule(initialState(NOW), 3, NOW).intervalDays).toBe(2);
  });
});
