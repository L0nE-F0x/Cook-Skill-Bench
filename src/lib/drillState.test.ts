import { describe, it, expect, vi } from 'vitest';
import {
  recomputeDrillFromWallClock,
  restoreDrillState,
  serializeDrillState,
  saveActiveDrillToStorage,
  loadActiveDrillFromStorage,
  requestScreenWakeLock,
  releaseScreenWakeLock,
  type DrillState,
  ACTIVE_DRILL_STORAGE_KEY,
} from './drillState';

function makeTimedRunning(overrides: Partial<DrillState> = {}): DrillState {
  return {
    techniqueId: 'knife-skills',
    durationMin: 15,
    remainingSeconds: 900,
    totalSeconds: 900,
    notes: 'claw grip focus',
    status: 'running',
    startTime: 1_000_000,
    elapsedBeforePause: 0,
    mode: 'timed',
    milestoneChecked: { 0: true },
    ...overrides,
  };
}

describe('recomputeDrillFromWallClock', () => {
  it('counts down timed remaining from wall clock', () => {
    const drill = makeTimedRunning({ startTime: 1_000_000, elapsedBeforePause: 0 });
    const next = recomputeDrillFromWallClock(drill, 1_000_000 + 120_000);
    expect(next.remainingSeconds).toBe(780);
    expect(next.status).toBe('running');
  });

  it('marks timed drill completed when elapsed exceeds total', () => {
    const drill = makeTimedRunning({ startTime: 1_000_000, totalSeconds: 60, remainingSeconds: 60 });
    const next = recomputeDrillFromWallClock(drill, 1_000_000 + 90_000);
    expect(next.status).toBe('completed');
    expect(next.remainingSeconds).toBe(0);
    expect(next.startTime).toBeUndefined();
  });

  it('counts up for untimed mode', () => {
    const drill = makeTimedRunning({
      mode: 'untimed',
      totalSeconds: 0,
      remainingSeconds: 0,
      startTime: 5_000_000,
      elapsedBeforePause: 10,
    });
    const next = recomputeDrillFromWallClock(drill, 5_000_000 + 45_000);
    expect(next.remainingSeconds).toBe(55);
    expect(next.status).toBe('running');
  });
});

describe('restoreDrillState / persistence round-trip', () => {
  it('restores techniqueId, notes, status, and recomputed remaining after simulated reload', () => {
    const startedAt = 2_000_000;
    const saved: DrillState = {
      techniqueId: 'saute',
      durationMin: 10,
      remainingSeconds: 600,
      totalSeconds: 600,
      notes: 'oil shimmer check',
      status: 'running',
      startTime: startedAt,
      elapsedBeforePause: 0,
      mode: 'timed',
      recipeId: undefined,
      milestoneChecked: { 1: true },
    };

    const raw = serializeDrillState(saved);
    const restored = restoreDrillState(raw, startedAt + 90_000);
    expect(restored).not.toBeNull();
    expect(restored!.techniqueId).toBe('saute');
    expect(restored!.notes).toBe('oil shimmer check');
    expect(restored!.status).toBe('running');
    expect(restored!.remainingSeconds).toBe(510);
    expect(restored!.mode).toBe('timed');
    expect(restored!.milestoneChecked?.[1]).toBe(true);
  });

  it('round-trips through mock storage like localStorage', () => {
    const store: Record<string, string> = {};
    const storage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
    };

    const startedAt = 3_000_000;
    const drill = makeTimedRunning({
      techniqueId: 'emulsion',
      notes: 'drop by drop',
      startTime: startedAt,
      totalSeconds: 300,
      remainingSeconds: 300,
      durationMin: 5,
    });

    saveActiveDrillToStorage(drill, storage);
    expect(store[ACTIVE_DRILL_STORAGE_KEY]).toBeTruthy();

    const reloaded = loadActiveDrillFromStorage(storage, startedAt + 30_000);
    expect(reloaded).not.toBeNull();
    expect(reloaded!.techniqueId).toBe('emulsion');
    expect(reloaded!.notes).toBe('drop by drop');
    expect(reloaded!.remainingSeconds).toBe(270);
    expect(reloaded!.status).toBe('running');

    saveActiveDrillToStorage(null, storage);
    expect(store[ACTIVE_DRILL_STORAGE_KEY]).toBeUndefined();
    expect(loadActiveDrillFromStorage(storage)).toBeNull();
  });

  it('returns null for invalid payloads', () => {
    expect(restoreDrillState(null)).toBeNull();
    expect(restoreDrillState('not-json')).toBeNull();
    expect(restoreDrillState('{"status":"idle"}')).toBeNull();
  });
});

describe('Wake Lock helpers', () => {
  it('requests screen wake lock when supported', async () => {
    const release = vi.fn(async () => {});
    const request = vi.fn(async () => ({ released: false, release }));
    const sentinel = await requestScreenWakeLock({ wakeLock: { request } });
    expect(request).toHaveBeenCalledWith('screen');
    expect(sentinel).not.toBeNull();
    expect(sentinel!.released).toBe(false);
  });

  it('returns null without throwing when Wake Lock API is missing', async () => {
    await expect(requestScreenWakeLock({})).resolves.toBeNull();
    await expect(requestScreenWakeLock({ wakeLock: undefined })).resolves.toBeNull();
  });

  it('returns null without throwing when request rejects', async () => {
    const request = vi.fn(async () => {
      throw new Error('NotAllowedError');
    });
    await expect(requestScreenWakeLock({ wakeLock: { request } })).resolves.toBeNull();
  });

  it('releaseScreenWakeLock does not throw for null or already released', async () => {
    await expect(releaseScreenWakeLock(null)).resolves.toBeUndefined();
    await expect(
      releaseScreenWakeLock({ released: true, release: async () => {} })
    ).resolves.toBeUndefined();
    const release = vi.fn(async () => {});
    await releaseScreenWakeLock({ released: false, release });
    expect(release).toHaveBeenCalled();
  });
});

describe('seed media path helpers', () => {
  it('builds static relative poster and video paths in seed source', async () => {
    const { readFile } = await import('node:fs/promises');
    const src = await readFile('src/db/dexie.ts', 'utf8');
    expect(src).toContain('techniquePosterPath');
    expect(src).toContain('./media/posters/');
    expect(src).toContain('./media/videos/');
    expect(src).not.toMatch(/from ['"]\.\.\/assets\//);
    expect(src.includes('Saut\u00e9') || /Saut\u00e9/.test(src)).toBe(true);
    expect(src.includes('\u00b0F') || /\u00b0F/.test(src)).toBe(true);
    expect(src).not.toContain('SautAc');
    expect(src).not.toContain('A\u00b0');
    const ids = [
      'knife-skills', 'saute', 'emulsion', 'roasting', 'braising', 'poaching',
      'breadmaking', 'blanching', 'pan-frying', 'fermentation', 'reduction', 'stock-making',
    ];
    for (const id of ids) {
      expect(src).toContain('./media/posters/' + id + '.webp');
      expect(src).toContain('./media/videos/' + id + '.mp4');
    }
  });
});
