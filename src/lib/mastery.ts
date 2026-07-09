import type { PracticeSession, SessionRubric } from '../types';

/** Effective 1-5 score from overall rating and optional rubric. */
export function effectiveSessionRating(
  rating: number,
  rubric?: SessionRubric
): number {
  if (rubric) {
    const avg = (rubric.setup + rubric.execution + rubric.finish) / 3;
    return Math.max(1, Math.min(5, Math.round(avg * 10) / 10));
  }
  return Math.max(1, Math.min(5, rating));
}

/**
 * Per-session mastery contribution 0-100.
 * Weights self-rating/rubric heavily; checklist completion lifts the score.
 */
export function sessionMasteryPoints(session: Pick<PracticeSession, 'rating' | 'rubric' | 'checklistPct' | 'focusCompleted' | 'focusTotal'>): number {
  const rating = effectiveSessionRating(session.rating, session.rubric);
  let checklist = session.checklistPct;
  if (checklist == null && session.focusTotal && session.focusTotal > 0) {
    checklist = (session.focusCompleted ?? 0) / session.focusTotal;
  }
  if (checklist == null) checklist = 1;
  checklist = Math.max(0, Math.min(1, checklist));

  // 0-100: rating maps to 0-100, then blend with checklist (up to 30% influence)
  const base = rating * 20;
  const blended = base * (0.7 + 0.3 * checklist);
  return Math.min(100, Math.round(blended));
}

/** Mastery = average of last N session mastery points (default 5). */
export function calculateMasteryFromSessions(
  sessions: PracticeSession[],
  lastN: number = 5
): number {
  if (sessions.length === 0) return 0;
  const sorted = [...sessions].sort((a, b) => b.completedAt - a.completedAt);
  const slice = sorted.slice(0, lastN);
  const sum = slice.reduce((acc, s) => acc + sessionMasteryPoints(s), 0);
  return Math.min(100, Math.round(sum / slice.length));
}

/** Map rating to SRS quality 0-5. */
export function ratingToSrsQuality(rating: number, checklistPct: number = 1): number {
  const r = effectiveSessionRating(rating);
  // Penalize incomplete checklists slightly
  const q = r * (0.85 + 0.15 * Math.max(0, Math.min(1, checklistPct)));
  return Math.max(0, Math.min(5, Math.round(q)));
}