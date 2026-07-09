/**
 * Pure helpers for active-drill wall-clock timing and persistence.
 * Kept free of React/Zustand so unit tests can drive the real logic.
 */

export type DrillMode = 'timed' | 'untimed';
export type DrillStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface DrillState {
  techniqueId: string;
  durationMin: number;
  remainingSeconds: number;
  totalSeconds: number;
  notes: string;
  status: DrillStatus;
  startTime?: number;
  elapsedBeforePause?: number;
  mode: DrillMode;
  recipeId?: string;
  milestoneChecked?: Record<number, boolean>;
}

export const ACTIVE_DRILL_STORAGE_KEY = 'cook_skill_active_drill';

/** Elapsed seconds for a running drill at `now` (wall clock). */
export function getElapsedSeconds(drill: DrillState, now: number = Date.now()): number {
  const base = drill.elapsedBeforePause || 0;
  if (drill.status === 'running' && drill.startTime) {
    return base + Math.floor((now - drill.startTime) / 1000);
  }
  return base;
}

/**
 * Recompute remainingSeconds (timed countdown) or elapsed count-up (untimed)
 * from wall-clock fields. Marks timed drills completed when remaining hits 0.
 */
export function recomputeDrillFromWallClock(
  drill: DrillState,
  now: number = Date.now()
): DrillState {
  if (drill.status !== 'running' || !drill.startTime) {
    return drill;
  }

  const totalElapsed = getElapsedSeconds(drill, now);

  if (drill.mode === 'timed') {
    const remainingSeconds = Math.max(0, drill.totalSeconds - totalElapsed);
    if (remainingSeconds <= 0) {
      return {
        ...drill,
        remainingSeconds: 0,
        status: 'completed',
        startTime: undefined,
        elapsedBeforePause: drill.totalSeconds,
      };
    }
    return {
      ...drill,
      remainingSeconds,
    };
  }

  // Untimed stopwatch: remainingSeconds stores elapsed count-up
  return {
    ...drill,
    remainingSeconds: totalElapsed,
  };
}

/** Serialize drill for storage (JSON-safe). */
export function serializeDrillState(drill: DrillState): string {
  return JSON.stringify(drill);
}

/**
 * Parse stored drill and re-sync display fields from wall clock.
 * Returns null if payload is missing/invalid.
 */
export function restoreDrillState(
  raw: string | null | undefined,
  now: number = Date.now()
): DrillState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DrillState;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.techniqueId || !parsed.mode) return null;
    if (!['running', 'paused', 'completed'].includes(parsed.status)) return null;

    // Normalize numeric fields
    const base: DrillState = {
      techniqueId: String(parsed.techniqueId),
      durationMin: Number(parsed.durationMin) || 0,
      remainingSeconds: Number(parsed.remainingSeconds) || 0,
      totalSeconds: Number(parsed.totalSeconds) || 0,
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      status: parsed.status,
      startTime: parsed.startTime ? Number(parsed.startTime) : undefined,
      elapsedBeforePause: parsed.elapsedBeforePause != null
        ? Number(parsed.elapsedBeforePause)
        : 0,
      mode: parsed.mode === 'untimed' ? 'untimed' : 'timed',
      recipeId: parsed.recipeId ? String(parsed.recipeId) : undefined,
      milestoneChecked: parsed.milestoneChecked && typeof parsed.milestoneChecked === 'object'
        ? parsed.milestoneChecked
        : {},
    };

    return recomputeDrillFromWallClock(base, now);
  } catch {
    return null;
  }
}

export function loadActiveDrillFromStorage(
  storage: Pick<Storage, 'getItem'> = localStorage,
  now: number = Date.now()
): DrillState | null {
  try {
    return restoreDrillState(storage.getItem(ACTIVE_DRILL_STORAGE_KEY), now);
  } catch {
    return null;
  }
}

export function saveActiveDrillToStorage(
  drill: DrillState | null,
  storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage
): void {
  try {
    if (!drill) {
      storage.removeItem(ACTIVE_DRILL_STORAGE_KEY);
      return;
    }
    storage.setItem(ACTIVE_DRILL_STORAGE_KEY, serializeDrillState(drill));
  } catch {
    // Quota / private mode — non-fatal
  }
}

/** Wake Lock helpers — pure enough to test with a mock navigator.wakeLock. */
export type WakeLockSentinelLike = {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
};

export type WakeLockNavigatorLike = {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
};

/**
 * Request a screen wake lock when supported. Returns the sentinel or null.
 * Never throws for missing API / permission denial.
 */
export async function requestScreenWakeLock(
  nav: WakeLockNavigatorLike = typeof navigator !== 'undefined' ? navigator : {}
): Promise<WakeLockSentinelLike | null> {
  try {
    if (!nav.wakeLock?.request) return null;
    const sentinel = await nav.wakeLock.request('screen');
    return sentinel;
  } catch {
    return null;
  }
}

/** Release a wake lock sentinel; no-op / no-throw if missing or already released. */
export async function releaseScreenWakeLock(
  sentinel: WakeLockSentinelLike | null | undefined
): Promise<void> {
  if (!sentinel || sentinel.released) return;
  try {
    await sentinel.release();
  } catch {
    // ignore
  }
}
