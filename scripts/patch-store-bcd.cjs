const fs = require('fs');
let t = fs.readFileSync('src/store/useSkillStore.ts', 'utf8');

// Imports
if (!t.includes("from '../lib/mastery'")) {
  t = t.replace(
    "} from '../lib/drillState';",
    `} from '../lib/drillState';
import { calculateMasteryFromSessions, ratingToSrsQuality } from '../lib/mastery';
import { updateSrsAfterReview, isDue } from '../lib/srs';
import type { ScheduledDrill, FullBackup, SessionRubric } from '../types';`
  );
}

t = t.replace(
  "import type { Technique, PracticeSession, UserPreferences, CapstoneRecipe } from '../types';",
  "import type { Technique, PracticeSession, UserPreferences, CapstoneRecipe, ScheduledDrill, FullBackup, SessionRubric } from '../types';"
);

// Remove duplicate if we double-imported
t = t.replace(
  /import type \{ ScheduledDrill, FullBackup, SessionRubric \} from '\.\.\/types';\r?\nimport type \{ Technique[\s\S]*?from '\.\.\/types';/,
  "import type { Technique, PracticeSession, UserPreferences, CapstoneRecipe, ScheduledDrill, FullBackup, SessionRubric } from '../types';"
);

// Replace getMasteryScore
t = t.replace(
  /const getMasteryScore = \(techSessions: PracticeSession\[\]\) => \{[\s\S]*?return Math\.min\(100, Math\.round\(avg \* 20\)\);\s*\};/,
  `const getMasteryScore = (techSessions: PracticeSession[]) =>
  calculateMasteryFromSessions(techSessions, 5);`
);

// Add schedules to SkillStore interface
if (!t.includes('schedules: ScheduledDrill')) {
  t = t.replace(
    'recipes: CapstoneRecipe[];\n  preferences: UserPreferences;',
    `recipes: CapstoneRecipe[];
  schedules: ScheduledDrill[];
  preferences: UserPreferences;`
  );
  t = t.replace(
    'completeRecipe: (recipeId: string, rating: number, notes: string) => Promise<void>;',
    `completeRecipe: (recipeId: string, rating: number, notes: string, rubric?: SessionRubric, checklistPct?: number) => Promise<void>;
  addSchedule: (techniqueId: string, plannedAt: number, durationMin: number, mode?: 'timed' | 'untimed') => Promise<void>;
  completeSchedule: (id: string) => Promise<void>;
  removeSchedule: (id: string) => Promise<void>;
  exportBackup: () => Promise<FullBackup>;
  importBackup: (backup: FullBackup) => Promise<void>;
  getDueTechniques: () => Technique[];`
  );
  t = t.replace(
    'completeDrill: (rating: number, finalNotes: string) => Promise<void>;',
    `completeDrill: (rating: number, finalNotes: string, rubric?: SessionRubric, checklistPct?: number) => Promise<void>;`
  );
}

// Initial state schedules
if (!t.includes('schedules: []') && !t.includes('schedules: boot')) {
  t = t.replace(
    'recipes: [],\n    preferences: initialPrefs,',
    'recipes: [],\n    schedules: [],\n    preferences: initialPrefs,'
  );
}

// loadData: load schedules + sync nextReview if missing
if (!t.includes('db.schedules')) {
  t = t.replace(
    'let recipes = await db.capstoneRecipes.toArray();',
    `let recipes = await db.capstoneRecipes.toArray();
        let schedules: ScheduledDrill[] = [];
        try {
          schedules = await db.schedules.toArray();
        } catch {
          schedules = [];
        }`
  );
  t = t.replace(
    /activeDrill: restoredDrill \?\? get\(\)\.activeDrill,\s*\}\);/,
    `activeDrill: restoredDrill ?? get().activeDrill,
          schedules,
        });`
  );
}

// completeDrill signature and body for SRS + checklist
// Find completeDrill: async (rating, finalNotes)
if (!t.includes('checklistPct?: number')) {
  // already updated interface; update implementation
  t = t.replace(
    'completeDrill: async (rating, finalNotes) => {',
    'completeDrill: async (rating, finalNotes, rubric, checklistPct) => {'
  );
}

// In completeRecipe
t = t.replace(
  'completeRecipe: async (recipeId, rating, notes) => {',
  'completeRecipe: async (recipeId, rating, notes, rubric, checklistPct) => {'
);

// When calling completeRecipe from completeDrill
t = t.replace(
  'await state.completeRecipe(activeDrill.recipeId, rating, finalNotes);',
  'await state.completeRecipe(activeDrill.recipeId, rating, finalNotes, rubric, checklistPct);'
);

// addSession call in completeDrill - need to include rubric fields
// Find await get().addSession({ after completeDrill non-recipe path
const addSessionNeedle = `await get().addSession({
        techniqueId,
        durationMin: calculatedDuration,
        rating,
        notes: finalNotes.trim() || 'Completed timed deliberate practice drill.',
        startedAt,
        completedAt,
        practiceType: activeDrill.mode,
        xpEarned,
      });`;

const addSessionNew = `const focusTotal = state.techniques.find(x => x.id === techniqueId)?.focusPoints?.length ?? 0;
      const pct = checklistPct != null ? checklistPct : 1;
      await get().addSession({
        techniqueId,
        durationMin: calculatedDuration,
        rating,
        notes: finalNotes.trim() || 'Completed timed deliberate practice drill.',
        startedAt,
        completedAt,
        practiceType: activeDrill.mode,
        xpEarned,
        rubric,
        checklistPct: pct,
        focusTotal,
        focusCompleted: Math.round(pct * focusTotal),
      });

      // SRS update on technique
      const quality = ratingToSrsQuality(rating, pct);
      const tech = state.techniques.find(x => x.id === techniqueId);
      const srs = updateSrsAfterReview(tech, quality, completedAt);
      await db.techniques.update(techniqueId, {
        nextReviewAt: srs.nextReviewAt,
        intervalDays: srs.intervalDays,
        easeFactor: srs.easeFactor,
        repetitions: srs.repetitions,
        lastPracticedAt: srs.lastPracticedAt,
      });`;

if (t.includes(addSessionNeedle)) {
  t = t.replace(addSessionNeedle, addSessionNew);
  console.log('completeDrill session+srs patched');
} else {
  console.log('addSession needle miss');
}

// completeRecipe session similarly
const recipeSession = `const newSession: Omit<PracticeSession, 'id'> = {
        techniqueId: recipe.techniqueId,
        durationMin: 30, // Default estimated time for Capstone Recipes
        rating,
        notes: notes.trim() || \`Mastered Capstone Challenge Recipe: \${recipe.name}\`,
        startedAt: Date.now() - 30 * 60 * 1000,
        completedAt: Date.now(),
        practiceType: 'untimed',
        xpEarned: recipe.xpReward
      };

      await state.addSession(newSession);`;

const recipeSessionNew = `const pct = checklistPct != null ? checklistPct : 1;
      const newSession: Omit<PracticeSession, 'id'> = {
        techniqueId: recipe.techniqueId,
        durationMin: 30,
        rating,
        notes: notes.trim() || \`Mastered Capstone Challenge Recipe: \${recipe.name}\`,
        startedAt: Date.now() - 30 * 60 * 1000,
        completedAt: Date.now(),
        practiceType: 'untimed',
        xpEarned: recipe.xpReward,
        rubric,
        checklistPct: pct,
      };
      await state.addSession(newSession);
      const quality = ratingToSrsQuality(rating, pct);
      const tech = state.techniques.find(x => x.id === recipe.techniqueId);
      const srs = updateSrsAfterReview(tech, quality, Date.now());
      await db.techniques.update(recipe.techniqueId, {
        nextReviewAt: srs.nextReviewAt,
        intervalDays: srs.intervalDays,
        easeFactor: srs.easeFactor,
        repetitions: srs.repetitions,
        lastPracticedAt: srs.lastPracticedAt,
      });`;

if (t.includes("Mastered Capstone Challenge Recipe:")) {
  // softer replace
  t = t.replace(
    /const newSession: Omit<PracticeSession, 'id'> = \{[\s\S]*?xpEarned: recipe\.xpReward\s*\};\s*await state\.addSession\(newSession\);/,
    recipeSessionNew.replace(/\$\{recipe\.name\}/g, '${recipe.name}')
  );
  console.log('recipe session patched', t.includes('ratingToSrsQuality'));
}

// Schedule + backup actions before closing of create()
if (!t.includes('addSchedule:')) {
  t = t.replace(
    'dismissLevelUp: () => {\n      set({ levelUpOccurred: null });\n    }\n  };\n});',
    `dismissLevelUp: () => {
      set({ levelUpOccurred: null });
    },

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
        .filter((tech) => isDue(tech.nextReviewAt, now, !tech.lastPracticedAt && tech.mastery === 0))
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
      await db.transaction('rw', db.techniques, db.sessions, db.capstoneRecipes, db.schedules, async () => {
        await db.techniques.clear();
        await db.sessions.clear();
        await db.capstoneRecipes.clear();
        await db.schedules.clear();
        if (backup.techniques?.length) await db.techniques.bulkAdd(backup.techniques);
        if (backup.sessions?.length) await db.sessions.bulkAdd(backup.sessions);
        if (backup.recipes?.length) await db.capstoneRecipes.bulkAdd(backup.recipes);
        if (backup.schedules?.length) await db.schedules.bulkAdd(backup.schedules);
      });
      if (typeof backup.xp === 'number') {
        localStorage.setItem('cook_skill_chef_xp', String(backup.xp));
      }
      if (backup.preferences) {
        localStorage.setItem('cook_skill_prefs', JSON.stringify(backup.preferences));
      }
      await get().loadData();
    },
  };
});`
  );
  console.log('schedule+backup added', t.includes('exportBackup'));
}

// resetDatabase clear schedules
if (!t.includes('db.schedules.clear')) {
  t = t.replace(
    'await db.capstoneRecipes.clear();',
    `await db.capstoneRecipes.clear();
      try { await db.schedules.clear(); } catch { /* v2 DBs */ }`
  );
}

fs.writeFileSync('src/store/useSkillStore.ts', t);
console.log('store len', t.length);
console.log('mastery import', t.includes('calculateMasteryFromSessions'));
console.log('getDue', t.includes('getDueTechniques'));
console.log('srs in complete', t.includes('updateSrsAfterReview'));
