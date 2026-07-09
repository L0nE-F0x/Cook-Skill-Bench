import { describe, it, expect } from 'vitest';
import { updateSrsAfterReview, isDue, defaultSrsState } from './srs';
import {
  calculateMasteryFromSessions,
  sessionMasteryPoints,
  effectiveSessionRating,
  ratingToSrsQuality,
} from './mastery';
import { activeCueAt, cuesFromInstructions } from './mediaCues';
import type { PracticeSession } from '../types';

describe('SRS updateSrsAfterReview', () => {
  it('schedules next review after a good session', () => {
    const now = 1_700_000_000_000;
    const next = updateSrsAfterReview(defaultSrsState(now), 5, now);
    expect(next.repetitions).toBe(1);
    expect(next.intervalDays).toBe(1);
    expect(next.nextReviewAt).toBe(now + 1 * 86400000);
    expect(next.lastPracticedAt).toBe(now);
  });

  it('resets interval on poor quality', () => {
    const now = 1_700_000_000_000;
    const prev = updateSrsAfterReview(undefined, 5, now);
    const fail = updateSrsAfterReview(prev, 1, now + 1000);
    expect(fail.repetitions).toBe(0);
    expect(fail.intervalDays).toBe(1);
  });

  it('isDue reflects nextReviewAt', () => {
    const now = 1000;
    expect(isDue(500, now)).toBe(true);
    expect(isDue(2000, now)).toBe(false);
    expect(isDue(undefined, now, true)).toBe(true);
  });
});

describe('mastery calculation', () => {
  it('weights checklist into session points', () => {
    const full = sessionMasteryPoints({ rating: 5, checklistPct: 1 });
    const none = sessionMasteryPoints({ rating: 5, checklistPct: 0 });
    expect(full).toBeGreaterThan(none);
    expect(full).toBeLessThanOrEqual(100);
  });

  it('averages last sessions for technique mastery', () => {
    const sessions: PracticeSession[] = [
      {
        id: '1',
        techniqueId: 'saute',
        durationMin: 10,
        rating: 5,
        notes: '',
        startedAt: 1,
        completedAt: 100,
        practiceType: 'timed',
        xpEarned: 40,
        checklistPct: 1,
      },
      {
        id: '2',
        techniqueId: 'saute',
        durationMin: 10,
        rating: 3,
        notes: '',
        startedAt: 1,
        completedAt: 200,
        practiceType: 'timed',
        xpEarned: 40,
        checklistPct: 1,
      },
    ];
    const m = calculateMasteryFromSessions(sessions, 5);
    expect(m).toBeGreaterThan(0);
    expect(m).toBeLessThanOrEqual(100);
    // newer 3-star and older 5-star average
    expect(m).toBe(
      Math.round(
        (sessionMasteryPoints(sessions[1]) + sessionMasteryPoints(sessions[0])) / 2
      )
    );
  });

  it('effectiveSessionRating uses rubric average', () => {
    expect(
      effectiveSessionRating(1, { setup: 5, execution: 5, finish: 5 })
    ).toBe(5);
  });

  it('ratingToSrsQuality stays in 0-5', () => {
    expect(ratingToSrsQuality(5, 1)).toBeLessThanOrEqual(5);
    expect(ratingToSrsQuality(1, 0)).toBeGreaterThanOrEqual(0);
  });
});

describe('media cues', () => {
  it('builds evenly spaced cues from instructions', () => {
    const cues = cuesFromInstructions(['A', 'B', 'C', 'D'], 12);
    expect(cues).toHaveLength(4);
    expect(cues[0].t).toBe(0);
    expect(cues[0].label).toBe('A');
    expect(cues[3].t).toBeLessThanOrEqual(12);
  });

  it('activeCueAt picks the latest cue at or before t', () => {
    const cues = [
      { t: 0, label: 'a' },
      { t: 5, label: 'b' },
      { t: 10, label: 'c' },
    ];
    expect(activeCueAt(cues, 0)?.label).toBe('a');
    expect(activeCueAt(cues, 6)?.label).toBe('b');
    expect(activeCueAt(cues, 11)?.label).toBe('c');
  });
});