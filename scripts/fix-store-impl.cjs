const fs = require('fs');
let t = fs.readFileSync('src/store/useSkillStore.ts', 'utf8');

// Remove duplicate import
t = t.replace(
  "import { updateSrsAfterReview, isDue } from '../lib/srs';\nimport type { ScheduledDrill, FullBackup, SessionRubric } from '../types';\n",
  "import { updateSrsAfterReview, isDue } from '../lib/srs';\n"
);

const impl = `
    addSchedule: async (techniqueId, plannedAt, durationMin, mode = 'timed') => {
      const item: ScheduledDrill = {
        id: \`sched-\${Date.now()}-\${Math.random().toString(36).slice(2, 8)}\`,
        techniqueId,
        plannedAt,
        durationMin,
        mode,
        completed: false,
        createdAt: Date.now(),
      };
      await db.schedules.add(item);
      const schedules = await db.schedules.toArray();
      set({ schedules });
    },

    completeSchedule: async (id) => {
      await db.schedules.update(id, { completed: true });
      const schedules = await db.schedules.toArray();
      set({ schedules });
    },

    removeSchedule: async (id) => {
      await db.schedules.delete(id);
      const schedules = await db.schedules.toArray();
      set({ schedules });
    },

    getDueTechniques: () => {
      const { techniques } = get();
      const now = Date.now();
      return techniques
        .filter((tech) =>
          isDue(tech.nextReviewAt, now, !tech.lastPracticedAt && tech.mastery === 0)
        )
        .sort((a, b) => (a.nextReviewAt ?? 0) - (b.nextReviewAt ?? 0));
    },

    exportBackup: async () => {
      const state = get();
      const backup: FullBackup = {
        version: 1,
        exportedAt: Date.now(),
        techniques: await db.techniques.toArray(),
        sessions: await db.sessions.toArray(),
        recipes: await db.capstoneRecipes.toArray(),
        schedules: await db.schedules.toArray(),
        xp: state.xp,
        preferences: state.preferences,
      };
      return backup;
    },

    importBackup: async (backup) => {
      if (!backup || backup.version !== 1) throw new Error('Unsupported backup version');
      await db.transaction(
        'rw',
        db.techniques,
        db.sessions,
        db.capstoneRecipes,
        db.schedules,
        async () => {
          await db.techniques.clear();
          await db.sessions.clear();
          await db.capstoneRecipes.clear();
          await db.schedules.clear();
          if (backup.techniques?.length) await db.techniques.bulkAdd(backup.techniques);
          if (backup.sessions?.length) await db.sessions.bulkAdd(backup.sessions);
          if (backup.recipes?.length) await db.capstoneRecipes.bulkAdd(backup.recipes);
          if (backup.schedules?.length) await db.schedules.bulkAdd(backup.schedules);
        }
      );
      if (typeof backup.xp === 'number') {
        localStorage.setItem('cook_skill_chef_xp', String(backup.xp));
      }
      if (backup.preferences) {
        localStorage.setItem('cook_skill_prefs', JSON.stringify(backup.preferences));
        get().setPreferences(backup.preferences);
      }
      await get().loadData();
    },
`;

if (!t.includes('addSchedule: async')) {
  t = t.replace(
    `dismissLevelUp: () => {
      set({ levelUpOccurred: null });
    }
  };
});`,
    `dismissLevelUp: () => {
      set({ levelUpOccurred: null });
    },
${impl}
  };
});`
  );
  console.log('impl inserted', t.includes('addSchedule: async'));
}

// Fix coreContentSync test optional name
let test = fs.readFileSync('src/lib/coreContentSync.test.ts', 'utf8');
test = test.replace(
  "expect(patch.name.length).toBeGreaterThan(0);",
  "expect(patch.name!.length).toBeGreaterThan(0);"
);
// also other patch.name uses
test = test.replace(
  /expect\(patch\.name\)\.toBe\(core\.name\);/g,
  "expect(patch.name).toBe(core.name);\n      expect(patch.name).toBeDefined();"
);
fs.writeFileSync('src/lib/coreContentSync.test.ts', test);

fs.writeFileSync('src/store/useSkillStore.ts', t);
console.log('done');
