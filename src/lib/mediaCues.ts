import type { MediaCue } from '../types';

/** Evenly space instruction steps across a duration (seconds). */
export function cuesFromInstructions(
  instructions: string[],
  durationSec: number = 12
): MediaCue[] {
  if (!instructions.length) return [];
  const n = instructions.length;
  return instructions.map((label, i) => ({
    t: Math.round((i / n) * durationSec * 10) / 10,
    label,
  }));
}

/** Active cue at time t (seconds). */
export function activeCueAt(cues: MediaCue[] | undefined, tSec: number): MediaCue | null {
  if (!cues || cues.length === 0) return null;
  const sorted = [...cues].sort((a, b) => a.t - b.t);
  let active: MediaCue | null = null;
  for (const c of sorted) {
    if (c.t <= tSec) active = c;
    else break;
  }
  return active ?? sorted[0] ?? null;
}