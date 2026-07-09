import { create } from 'zustand';
import { db, CORE_TECHNIQUES, DEFAULT_CAPSTONE_RECIPES, getCoreContentSyncUpdate } from '../db/dexie';
import type { Technique, PracticeSession, UserPreferences, CapstoneRecipe, ScheduledDrill, FullBackup, SessionRubric } from '../types';
import {
  type DrillState,
  loadActiveDrillFromStorage,
  saveActiveDrillToStorage,
  recomputeDrillFromWallClock,
} from '../lib/drillState';
import { calculateMasteryFromSessions, ratingToSrsQuality } from '../lib/mastery';
import { updateSrsAfterReview, isDue } from '../lib/srs';

interface SkillStore {
  techniques: Technique[];
  sessions: PracticeSession[];
  recipes: CapstoneRecipe[];
  schedules: ScheduledDrill[];
  preferences: UserPreferences;
  activeDrill: DrillState | null;
  isLoading: boolean;
  xp: number;
  levelUpOccurred: number | null; // Stores level number if just leveled up

  // Initializer
  loadData: () => Promise<void>;

  // Technique actions
  addTechnique: (
    name: string, 
    category: string, 
    prerequisites: string[],
    description?: string,
    instructions?: string[],
    focusPoints?: string[]
  ) => Promise<void>;
  
  // Session actions
  addSession: (session: Omit<PracticeSession, 'id'>) => Promise<void>;

  // Recipe actions
  completeRecipe: (recipeId: string, rating: number, notes: string, rubric?: SessionRubric, checklistPct?: number) => Promise<void>;
  addSchedule: (techniqueId: string, plannedAt: number, durationMin: number, mode?: 'timed' | 'untimed') => Promise<void>;
  completeSchedule: (id: string) => Promise<void>;
  removeSchedule: (id: string) => Promise<void>;
  exportBackup: () => Promise<FullBackup>;
  importBackup: (backup: FullBackup) => Promise<void>;
  getDueTechniques: () => Technique[];

  // Database operations
  resetDatabase: () => Promise<void>;

  // Preferences
  setPreferences: (prefs: Partial<UserPreferences>) => void;

  // Active Drill actions
  startDrill: (techniqueId: string, durationMin: number, mode?: 'timed' | 'untimed', recipeId?: string) => void;
  toggleMilestone: (index: number) => void;
  pauseDrill: () => void;
  resumeDrill: () => void;
  tickDrill: () => void;
  updateDrillNotes: (notes: string) => void;
  completeDrill: (rating: number, finalNotes: string, rubric?: SessionRubric, checklistPct?: number) => Promise<void>;
  cancelDrill: () => void;
  dismissLevelUp: () => void;
  finishActiveDrill: () => void;
}

// Chef ranks based on level thresholds
export const getChefLevelInfo = (xp: number) => {
  // Math formula for progression curve: Level = Math.floor(Math.sqrt(xp / 100)) + 1
  // level 1 = 0 XP
  // level 2 = 100 XP
  // level 3 = 400 XP
  // level 4 = 900 XP
  // level 5 = 1600 XP
  // level 6 = 2500 XP
  // level 7 = 3600 XP
  // level 8 = 4900 XP
  // level 9 = 6400 XP
  // level 10 = 8100 XP
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  
  let rank = 'Kitchen Porter';
  if (level >= 10) rank = 'Grand Master Chef';
  else if (level >= 8) rank = 'Executive Chef';
  else if (level >= 6) rank = 'Sous Chef';
  else if (level >= 5) rank = 'Chef de Partie';
  else if (level >= 4) rank = 'Commis Chef';
  else if (level >= 3) rank = 'Line Cook';
  else if (level >= 2) rank = 'Prep Cook';

  const xpForCurrentLevel = Math.pow(level - 1, 2) * 100;
  const xpForNextLevel = Math.pow(level, 2) * 100;
  const levelProgress = xpForNextLevel - xpForCurrentLevel > 0
    ? ((xp - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100
    : 100;

  return {
    level,
    rank,
    xpForCurrentLevel,
    xpForNextLevel,
    levelProgress: Math.min(100, Math.max(0, levelProgress))
  };
};

// Helper to calculate mastery
const getMasteryScore = (techSessions: PracticeSession[]) =>
  calculateMasteryFromSessions(techSessions, 5);

export const useSkillStore = create<SkillStore>((set, get) => {
  // Read default preferences from localStorage
  const savedPrefs = localStorage.getItem('cook_skill_prefs');
  const initialPrefs: UserPreferences = savedPrefs
    ? JSON.parse(savedPrefs)
    : {
        theme: 'light',
        soundEnabled: true,
        lastActiveView: 'dashboard',
      };

  // Apply theme class on boot
  if (typeof document !== 'undefined') {
    if (initialPrefs.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  // Restore drill early so UI can show timer bar before async loadData finishes
  const bootDrill = typeof localStorage !== 'undefined'
    ? loadActiveDrillFromStorage()
    : null;

  return {
    techniques: [],
    sessions: [],
    recipes: [],
    schedules: [],
    preferences: initialPrefs,
    activeDrill: bootDrill,
    isLoading: true,
    xp: 0,
    levelUpOccurred: null,

    loadData: async () => {
      set({ isLoading: true });
      try {
        // Ensure Dexie is open
        await db.open();
        
        let techs = await db.techniques.toArray();
        const sess = await db.sessions.toArray();
        let recipes = await db.capstoneRecipes.toArray();
        let schedules: ScheduledDrill[] = [];
        try {
          schedules = await db.schedules.toArray();
        } catch {
          schedules = [];
        }

        // Load XP from localStorage
        const savedXp = localStorage.getItem('cook_skill_chef_xp');
        const xp = savedXp ? parseInt(savedXp, 10) : 0;

        // Restore in-progress drill across full page reload
        const restoredDrill = loadActiveDrillFromStorage();

        // Fallback: If DB was cleared or empty
        if (techs.length === 0) {
          await db.techniques.bulkAdd(CORE_TECHNIQUES);
          techs = await db.techniques.toArray();
        }

        if (recipes.length === 0) {
          await db.capstoneRecipes.bulkAdd(DEFAULT_CAPSTONE_RECIPES);
          recipes = await db.capstoneRecipes.toArray();
        }

        // Migration & Asset Sync Check: Always sync latest name, instructions, images, video paths, and cuisine from CORE_TECHNIQUES in code
        if (techs.length > 0) {
          for (const coreTech of CORE_TECHNIQUES) {
            const existing = techs.find(t => t.id === coreTech.id);
            if (existing) {
              await db.techniques.update(coreTech.id, getCoreContentSyncUpdate(coreTech));
            } else {
              await db.techniques.add(coreTech);
            }
          }
          // Reload from DB after sync updates
          techs = await db.techniques.toArray();
        }

        // Recalculate mastery based on current sessions just to ensure integrity
        const updatedTechs = techs.map(t => {
          const techSessions = sess.filter(s => s.techniqueId === t.id);
          const mastery = getMasteryScore(techSessions);
          if (mastery !== t.mastery) {
            db.techniques.update(t.id, { mastery });
            return { ...t, mastery };
          }
          return t;
        });

        set({
          techniques: updatedTechs,
          sessions: sess,
          recipes,
          xp,
          isLoading: false,
          activeDrill: restoredDrill ?? get().activeDrill,
          schedules,
        });
        if (restoredDrill) {
          saveActiveDrillToStorage(restoredDrill);
        }
      } catch (err) {
        console.error('Failed to load database:', err);
        set({ isLoading: false });
      }
    },

    addTechnique: async (name, category, prerequisites, description, instructions, focusPoints) => {
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `tech-${Date.now()}`;
      
      // Check if id already exists
      const exists = await db.techniques.get(id);
      const uniqueId = exists ? `${id}-${Date.now()}` : id;

      const newTech: Technique = {
        id: uniqueId,
        name,
        category,
        mastery: 0,
        prerequisites,
        createdAt: Date.now(),
        description: description?.trim() || 'A custom culinary technique to master.',
        cuisine: 'Global',
        instructions: instructions && instructions.length > 0 
          ? instructions 
          : ['Practice this technique for the scheduled duration.', 'Focus on safety and consistency.'],
        focusPoints: focusPoints && focusPoints.length > 0 
          ? focusPoints 
          : ['Maintain clean setup', 'Focus on steady progress']
      };

      await db.techniques.add(newTech);
      await get().loadData();
    },

    addSession: async (sessionData) => {
      const id = `sess-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newSession: PracticeSession = {
        ...sessionData,
        id,
        practiceType: sessionData.practiceType || 'timed',
      };

      await db.sessions.add(newSession);

      // Fetch all sessions for this technique to update mastery
      const techSessions = await db.sessions.where('techniqueId').equals(sessionData.techniqueId).toArray();
      const newMastery = getMasteryScore(techSessions);

      // Update in Dexie
      await db.techniques.update(sessionData.techniqueId, { mastery: newMastery });

      // Reload into Zustand state
      await get().loadData();
    },

    completeRecipe: async (recipeId, rating, notes, rubric, checklistPct) => {
      const state = get();
      const recipe = state.recipes.find(r => r.id === recipeId);
      if (!recipe) return;

      // 1. Mark as completed in Dexie DB
      await db.capstoneRecipes.update(recipeId, { isCompleted: true });

      // 2. Add session log for this technique
      const pct = checklistPct != null ? checklistPct : 1;
      const newSession: Omit<PracticeSession, 'id'> = {
        techniqueId: recipe.techniqueId,
        durationMin: 30,
        rating,
        notes: notes.trim() || `Mastered Capstone Challenge Recipe: ${recipe.name}`,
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
      });

      // 3. Update XP and Ranks
      const newXp = state.xp + recipe.xpReward;
      const oldLevelInfo = getChefLevelInfo(state.xp);
      const newLevelInfo = getChefLevelInfo(newXp);

      localStorage.setItem('cook_skill_chef_xp', newXp.toString());

      // Update local state
      const updatedRecipes = state.recipes.map(r => 
        r.id === recipeId ? { ...r, isCompleted: true } : r
      );

      saveActiveDrillToStorage(null);
      set({
        xp: newXp,
        recipes: updatedRecipes,
        activeDrill: null,
        levelUpOccurred: newLevelInfo.level > oldLevelInfo.level ? newLevelInfo.level : null
      });
    },

    resetDatabase: async () => {
      set({ isLoading: true });
      await db.sessions.clear();
      await db.techniques.clear();
      await db.capstoneRecipes.clear();
      try { await db.schedules.clear(); } catch { /* v2 DBs */ }
      
      await db.techniques.bulkAdd(CORE_TECHNIQUES);
      await db.capstoneRecipes.bulkAdd(DEFAULT_CAPSTONE_RECIPES);
      
      localStorage.removeItem('cook_skill_chef_xp');
      
      // Clear active timer state
      saveActiveDrillToStorage(null);
      set({ activeDrill: null, xp: 0, levelUpOccurred: null });
      
      await get().loadData();
    },

    setPreferences: (newPrefs) => {
      set((state) => {
        const preferences = { ...state.preferences, ...newPrefs };
        localStorage.setItem('cook_skill_prefs', JSON.stringify(preferences));
        
        // Handle HTML classes for theme if dark mode is supported
        if (preferences.theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }

        return { preferences };
      });
    },

    startDrill: (techniqueId, durationMin, mode = 'timed', recipeId) => {
      const totalSeconds = durationMin * 60;
      
      // Initialize milestone checkouts if starting a capstone challenge
      const milestoneChecked: Record<number, boolean> = {};
      
      const drill: DrillState = {
          techniqueId,
          durationMin,
          remainingSeconds: mode === 'timed' ? totalSeconds : 0,
          totalSeconds: mode === 'timed' ? totalSeconds : 0,
          notes: '',
          status: 'running',
          startTime: Date.now(),
          elapsedBeforePause: 0,
          mode,
          recipeId,
          milestoneChecked
        };
      set({ activeDrill: drill });
      saveActiveDrillToStorage(drill);
    },

    toggleMilestone: (index) => {
      set((state) => {
        if (!state.activeDrill) return {};
        const milestoneChecked = { ...(state.activeDrill.milestoneChecked || {}) };
        milestoneChecked[index] = !milestoneChecked[index];
        const activeDrill = {
          ...state.activeDrill,
          milestoneChecked
        };
        saveActiveDrillToStorage(activeDrill);
        return { activeDrill };
      });
    },

    pauseDrill: () => {
      const { activeDrill } = get();
      if (!activeDrill || activeDrill.status !== 'running' || !activeDrill.startTime) return;

      const elapsedThisPeriod = Math.floor((Date.now() - activeDrill.startTime) / 1000);
      const totalElapsed = (activeDrill.elapsedBeforePause || 0) + elapsedThisPeriod;

      const paused: DrillState = {
          ...activeDrill,
          status: 'paused',
          elapsedBeforePause: totalElapsed,
          remainingSeconds: activeDrill.mode === 'timed' 
            ? Math.max(0, activeDrill.totalSeconds - totalElapsed)
            : totalElapsed,
          startTime: undefined,
        };
      set({ activeDrill: paused });
      saveActiveDrillToStorage(paused);
    },

    resumeDrill: () => {
      const { activeDrill } = get();
      if (!activeDrill || activeDrill.status !== 'paused') return;

      const resumed: DrillState = {
        ...activeDrill,
        status: 'running',
        startTime: Date.now(),
      };
      set({ activeDrill: resumed });
      saveActiveDrillToStorage(resumed);
    },

    tickDrill: () => {
      const { activeDrill } = get();
      if (!activeDrill || activeDrill.status !== 'running') return;

      const next = recomputeDrillFromWallClock(activeDrill, Date.now());
      if (
        next.remainingSeconds !== activeDrill.remainingSeconds ||
        next.status !== activeDrill.status
      ) {
        set({ activeDrill: next });
        saveActiveDrillToStorage(next);
      }
    },

    updateDrillNotes: (notes) => {
      set((state) => {
        if (!state.activeDrill) return {};
        const activeDrill = {
          ...state.activeDrill,
          notes,
        };
        saveActiveDrillToStorage(activeDrill);
        return { activeDrill };
      });
    },

    completeDrill: async (rating, finalNotes, rubric, checklistPct) => {
      const state = get();
      const { activeDrill, xp } = state;
      if (!activeDrill) return;

      // If this was a Capstone Recipe, execute its custom completion routine
      if (activeDrill.recipeId) {
        await state.completeRecipe(activeDrill.recipeId, rating, finalNotes, rubric, checklistPct);
        return;
      }

      const durationMin = activeDrill.durationMin;
      const techniqueId = activeDrill.techniqueId;

      // Calculate timestamps
      const completedAt = Date.now();
      const startedAt = completedAt - durationMin * 60 * 1000;

      // Calculate XP reward
      // Timed drill gives 4 XP per min. Untimed recipe tracker gives 50 XP base + 2 XP per elapsed min
      let xpEarned = 50; 
      let calculatedDuration = durationMin;
      
      if (activeDrill.mode === 'timed') {
        xpEarned = Math.round(durationMin * 4);
      } else {
        const elapsedSecs = activeDrill.elapsedBeforePause || 0;
        calculatedDuration = Math.max(5, Math.round(elapsedSecs / 60));
        xpEarned = Math.round(calculatedDuration * 2) + 50;
      }

      // Add to session logs
      const focusTotal = state.techniques.find(x => x.id === techniqueId)?.focusPoints?.length ?? 0;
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
      });

      // Update XP & level
      const newXp = xp + xpEarned;
      const oldLevelInfo = getChefLevelInfo(xp);
      const newLevelInfo = getChefLevelInfo(newXp);

      localStorage.setItem('cook_skill_chef_xp', newXp.toString());

      // Clear active timer state and set level up modal if unlocked
      saveActiveDrillToStorage(null);
      set({ 
        activeDrill: null,
        xp: newXp,
        levelUpOccurred: newLevelInfo.level > oldLevelInfo.level ? newLevelInfo.level : null
      });
    },

    cancelDrill: () => {
      set({ activeDrill: null });
      saveActiveDrillToStorage(null);
    },

    finishActiveDrill: () => {
      const { activeDrill } = get();
      if (!activeDrill) return;

      const elapsed = activeDrill.mode === 'timed'
        ? activeDrill.totalSeconds
        : activeDrill.remainingSeconds;

      const completed: DrillState = {
        ...activeDrill,
        status: 'completed',
        startTime: undefined,
        elapsedBeforePause: elapsed
      };
      set({ activeDrill: completed });
      saveActiveDrillToStorage(completed);
    },

    dismissLevelUp: () => {
      set({ levelUpOccurred: null });
    },

    addSchedule: async (techniqueId, plannedAt, durationMin, mode = 'timed') => {
      const item: ScheduledDrill = {
        id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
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

  };
});
