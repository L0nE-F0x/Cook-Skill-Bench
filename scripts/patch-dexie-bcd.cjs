const fs = require('fs');
let t = fs.readFileSync('src/db/dexie.ts', 'utf8');

if (!t.includes('enrichTechniques')) {
  t = t.replace(
    "import type { Technique, PracticeSession, CapstoneRecipe } from '../types';",
    "import type { Technique, PracticeSession, CapstoneRecipe, ScheduledDrill } from '../types';\nimport { enrichAll } from './enrichTechniques';"
  );
}

const oldHelper =
  /export function getCoreContentSyncUpdate\(core: Technique\): Pick<[\s\S]*?prerequisites: core\.prerequisites,\s*\};\s*\}/;
const newHelper = `export function getCoreContentSyncUpdate(core: Technique): Partial<Technique> {
  return {
    name: core.name,
    category: core.category,
    description: core.description,
    instructions: core.instructions,
    focusPoints: core.focusPoints,
    image: core.image,
    video: core.video,
    cuisine: core.cuisine,
    prerequisites: core.prerequisites,
    cues: core.cues,
    failureModes: core.failureModes,
    equipment: core.equipment,
    safetyNotes: core.safetyNotes,
  };
}`;
if (oldHelper.test(t)) {
  t = t.replace(oldHelper, newHelper);
  console.log('helper replaced');
} else {
  console.log('helper pattern miss — trying alternate');
  const idx = t.indexOf('export function getCoreContentSyncUpdate');
  if (idx >= 0) {
    const end = t.indexOf('export const CORE_TECHNIQUES', idx);
    if (end > idx) {
      t = t.slice(0, idx) + newHelper + '\n\n' + t.slice(end);
      console.log('helper replaced by slice');
    }
  }
}

if (!t.includes('enrichAll(')) {
  t = t.replace(
    'export const CORE_TECHNIQUES: Technique[] = [',
    'const CORE_TECHNIQUES_RAW: Technique[] = ['
  );
  t = t.replace(
    /];\s*\r?\n\s*export const DEFAULT_CAPSTONE_RECIPES/,
    '];\n\nexport const CORE_TECHNIQUES: Technique[] = enrichAll(CORE_TECHNIQUES_RAW);\n\nexport const DEFAULT_CAPSTONE_RECIPES'
  );
  console.log('enrich wrap', t.includes('enrichAll(CORE_TECHNIQUES_RAW)'));
}

if (!t.includes('schedules')) {
  t = t.replace(
    `export class CookSkillDatabase extends Dexie {
  techniques!: Table<Technique>;
  sessions!: Table<PracticeSession>;
  capstoneRecipes!: Table<CapstoneRecipe>;

  constructor() {
    super('CookSkillDatabase');
    this.version(2).stores({
      techniques: 'id, name, category, mastery, createdAt, cuisine',
      sessions: 'id, techniqueId, completedAt, practiceType',
      capstoneRecipes: 'id, name, techniqueId, requiredMastery, isCompleted'
    });
  }
}`,
    `export class CookSkillDatabase extends Dexie {
  techniques!: Table<Technique>;
  sessions!: Table<PracticeSession>;
  capstoneRecipes!: Table<CapstoneRecipe>;
  schedules!: Table<ScheduledDrill>;

  constructor() {
    super('CookSkillDatabase');
    this.version(2).stores({
      techniques: 'id, name, category, mastery, createdAt, cuisine',
      sessions: 'id, techniqueId, completedAt, practiceType',
      capstoneRecipes: 'id, name, techniqueId, requiredMastery, isCompleted'
    });
    this.version(3).stores({
      techniques: 'id, name, category, mastery, createdAt, cuisine, nextReviewAt',
      sessions: 'id, techniqueId, completedAt, practiceType',
      capstoneRecipes: 'id, name, techniqueId, requiredMastery, isCompleted',
      schedules: 'id, techniqueId, plannedAt, completed'
    });
  }
}`
  );
  console.log('schema v3', t.includes("version(3)"));
}

fs.writeFileSync('src/db/dexie.ts', t);
console.log('dexie ok', t.includes('enrichAll'), t.includes('failureModes: core'));
