/**
 * Spaced repetition (SM-2 lite) for technique reviews.
 */

export interface SrsState {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewAt: number;
  lastPracticedAt: number;
}

export function defaultSrsState(now: number = Date.now()): SrsState {
  return {
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextReviewAt: now,
    lastPracticedAt: 0,
  };
}

/**
 * quality: 0-5 (map from session rating 1-5, or 0 for fail).
 * Returns updated SRS fields.
 */
export function updateSrsAfterReview(
  prev: Partial<SrsState> | undefined,
  quality: number,
  now: number = Date.now()
): SrsState {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const ease = Math.max(1.3, (prev?.easeFactor ?? 2.5) + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  let reps = prev?.repetitions ?? 0;
  let interval = prev?.intervalDays ?? 0;

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 3;
    else interval = Math.max(1, Math.round(interval * ease));
    reps += 1;
  }

  const nextReviewAt = now + interval * 24 * 60 * 60 * 1000;

  return {
    intervalDays: interval,
    easeFactor: Math.round(ease * 100) / 100,
    repetitions: reps,
    nextReviewAt,
    lastPracticedAt: now,
  };
}

export function isDue(
  nextReviewAt: number | undefined,
  now: number = Date.now(),
  neverPracticed: boolean = false
): boolean {
  if (neverPracticed) return true;
  if (nextReviewAt == null) return true;
  return nextReviewAt <= now;
}

export function daysUntilDue(nextReviewAt: number | undefined, now: number = Date.now()): number {
  if (nextReviewAt == null) return 0;
  return Math.ceil((nextReviewAt - now) / (24 * 60 * 60 * 1000));
}