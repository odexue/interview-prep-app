// SM-2 spaced repetition with four answer buttons (Again/Hard/Good/Easy).
// Pure function: given a card's state and a rating, return the next state.

export const RATINGS = ["again", "hard", "good", "easy"] as const;
export type Rating = 0 | 1 | 2 | 3; // index into RATINGS

export interface SrsState {
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  dueAt: Date;
}

export const MIN_EASE = 1.3;
export const DEFAULT_EASE = 2.5;
const AGAIN_DELAY_MIN = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export function initialState(now = new Date()): SrsState {
  return { ease: DEFAULT_EASE, intervalDays: 0, reps: 0, lapses: 0, dueAt: now };
}

export function schedule(state: SrsState, rating: Rating, now = new Date()): SrsState {
  if (rating === 0) {
    // Forgot it: relearn soon, reset the streak, make future intervals shorter.
    return {
      ease: Math.max(MIN_EASE, round2(state.ease - 0.2)),
      intervalDays: 0,
      reps: 0,
      lapses: state.lapses + 1,
      dueAt: new Date(now.getTime() + AGAIN_DELAY_MIN * 60 * 1000),
    };
  }

  let ease = state.ease;
  let interval: number;

  if (rating === 1) {
    ease = Math.max(MIN_EASE, round2(ease - 0.15));
    interval = state.reps === 0 ? 1 : Math.max(state.intervalDays + 1, Math.round(state.intervalDays * 1.2));
  } else {
    // Classic SM-2 progression: 1 day, 6 days, then interval * ease.
    if (state.reps === 0) interval = 1;
    else if (state.reps === 1) interval = 6;
    else interval = Math.round(state.intervalDays * ease);

    if (rating === 3) {
      ease = round2(ease + 0.15);
      interval = Math.max(interval + 1, Math.round(interval * 1.3));
    }
  }

  return {
    ease,
    intervalDays: interval,
    reps: state.reps + 1,
    lapses: state.lapses,
    dueAt: new Date(now.getTime() + interval * DAY_MS),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
