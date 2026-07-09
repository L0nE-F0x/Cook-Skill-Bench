export interface MediaCue {
  /** Seconds from start of video/loop */
  t: number;
  label: string;
}

export interface Technique {
  id: string;
  name: string;
  category: string;
  mastery: number;
  prerequisites: string[];
  createdAt: number;
  description: string;
  instructions: string[];
  focusPoints: string[];
  image?: string;
  video?: string;
  cuisine: string;
  cues?: MediaCue[];
  failureModes?: string[];
  equipment?: string[];
  safetyNotes?: string[];
  nextReviewAt?: number;
  intervalDays?: number;
  easeFactor?: number;
  repetitions?: number;
  lastPracticedAt?: number;
}

export interface CapstoneRecipe {
  id: string;
  name: string;
  techniqueId: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  cuisine: string;
  requiredMastery: number;
  isCompleted: boolean;
  xpReward: number;
  description: string;
  milestones: string[];
  estimatedMin?: number;
}

export interface SessionRubric {
  setup: number;
  execution: number;
  finish: number;
}

export interface PracticeSession {
  id: string;
  techniqueId: string;
  durationMin: number;
  rating: number;
  notes: string;
  startedAt: number;
  completedAt: number;
  practiceType: 'timed' | 'untimed';
  xpEarned: number;
  rubric?: SessionRubric;
  focusCompleted?: number;
  focusTotal?: number;
  checklistPct?: number;
}

export interface ScheduledDrill {
  id: string;
  techniqueId: string;
  plannedAt: number;
  durationMin: number;
  mode: 'timed' | 'untimed';
  completed: boolean;
  createdAt: number;
  notes?: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  lastActiveView: string;
}

export interface FullBackup {
  version: 1;
  exportedAt: number;
  techniques: Technique[];
  sessions: PracticeSession[];
  recipes: CapstoneRecipe[];
  schedules: ScheduledDrill[];
  xp: number;
  preferences: UserPreferences;
}