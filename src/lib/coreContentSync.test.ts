import { describe, it, expect } from 'vitest';
import { readFile } from 'node:fs/promises';
import { CORE_TECHNIQUES, getCoreContentSyncUpdate } from '../db/dexie';
import type { Technique } from '../types';

/**
 * Simulates the load-time IndexedDB merge used by useSkillStore.loadData:
 * existing row fields are overwritten by getCoreContentSyncUpdate(core).
 */
function applyCoreSyncToExisting(
  existing: Technique,
  core: Technique
): Technique {
  return {
    ...existing,
    ...getCoreContentSyncUpdate(core),
  };
}

describe('getCoreContentSyncUpdate (load-time CORE seed sync)', () => {
  it('includes name so mojibake display names are repaired without full reset', () => {
    const core = CORE_TECHNIQUES.find((t) => t.id === 'saute');
    expect(core).toBeTruthy();
    const patch = getCoreContentSyncUpdate(core!);
    expect(Object.keys(patch)).toEqual(
      expect.arrayContaining([
        'name',
        'category',
        'description',
        'instructions',
        'focusPoints',
        'image',
        'video',
        'cuisine',
        'prerequisites',
      ])
    );
    expect(patch.name).toBe('Saut' + String.fromCharCode(0xe9));
    expect(patch.image).toBe('./media/posters/saute.webp');
    expect(patch.video).toBe('./media/videos/saute.mp4');
  });

  it('repairs a corrupted IndexedDB-style row on the real merge path', () => {
    const core = CORE_TECHNIQUES.find((t) => t.id === 'saute')!;
    const corrupted: Technique = {
      ...core,
      name: 'SautAc',
      description: 'stale description',
      image: '/old-hashed-asset.png',
      video: '/old-hashed-asset.mp4',
      mastery: 40,
    };

    const merged = applyCoreSyncToExisting(corrupted, core);

    expect(merged.name).toBe('Saut' + String.fromCharCode(0xe9));
    expect(merged.name).not.toBe('SautAc');
    expect(merged.description).toBe(core.description);
    expect(merged.image).toBe(core.image);
    expect(merged.video).toBe(core.video);
    expect(merged.mastery).toBe(40);
  });

  it('store loadData uses getCoreContentSyncUpdate for existing core rows', async () => {
    const storeSrc = await readFile('src/store/useSkillStore.ts', 'utf8');
    expect(storeSrc).toContain('getCoreContentSyncUpdate(coreTech)');
    expect(storeSrc).not.toMatch(
      /db\.techniques\.update\(coreTech\.id, \{\s*description: coreTech/
    );
  });

  it('syncs all twelve core technique names from seed', () => {
    expect(CORE_TECHNIQUES).toHaveLength(12);
    for (const core of CORE_TECHNIQUES) {
      const patch = getCoreContentSyncUpdate(core);
      expect(patch.name).toBe(core.name);
      expect(patch.name).toBeDefined();
      expect(patch.name!.length).toBeGreaterThan(0);
    }
  });
});
