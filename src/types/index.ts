export interface Technique {
  id: string;
  name: string;
  category: string;
  mastery: number; // 0 - 100
  prerequisites: string[]; // IDs of other techniques
  createdAt: number;
  description: string;
  instructions: string[];
  focusPoints: string[];
  image?: string;
  video?: string;
  cuisine: string; // e.g. "French", "Japanese", "Italian", "Global"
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
}

export interface PracticeSession {
  id: string;
  techniqueId: string;
  durationMin: number;
  rating: number; // 1 - 5
  notes: string;
  startedAt: number;
  completedAt: number;
  practiceType: 'timed' | 'untimed'; // Timed countdown vs long-running milestone tracker
  xpEarned: number;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  lastActiveView: string;
}
