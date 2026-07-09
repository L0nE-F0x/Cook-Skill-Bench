const fs = require('fs');
let drills = fs.readFileSync('src/views/Drills.tsx', 'utf8');
drills = drills.replace(
  `const handleSave = async () => {
    const focusKeys = Object.keys(checkedFocus);
    const focusTotal = activeTechObj?.focusPoints?.length ?? focusKeys.length;
    const focusCompleted = Object.values(checkedFocus).filter(Boolean).length;
    const checklistPct = focusTotal > 0 ? focusCompleted / focusTotal : 1;
    const rubric = { setup: rubricSetup, execution: rubricExecution, finish: rubricFinish };
    const avgRubric = Math.round((rubricSetup + rubricExecution + rubricFinish) / 3);
    await completeDrill(avgRubric || rating, finalNotes, rubric, checklistPct);`,
  `const handleSave = async () => {
    const techForSave = activeDrill
      ? techniques.find((t) => t.id === activeDrill.techniqueId)
      : null;
    const focusKeys = Object.keys(checkedFocus);
    const focusTotal = techForSave?.focusPoints?.length ?? focusKeys.length;
    const focusCompleted = Object.values(checkedFocus).filter(Boolean).length;
    const checklistPct = focusTotal > 0 ? focusCompleted / focusTotal : 1;
    const rubric = { setup: rubricSetup, execution: rubricExecution, finish: rubricFinish };
    const avgRubric = Math.round((rubricSetup + rubricExecution + rubricFinish) / 3);
    await completeDrill(avgRubric || rating, finalNotes, rubric, checklistPct);`
);
fs.writeFileSync('src/views/Drills.tsx', drills);
console.log('handleSave fixed');

// Merge dashboard lucide imports
let dash = fs.readFileSync('src/views/Dashboard.tsx', 'utf8');
dash = dash.replace(
  `import { 
  Award, 
  Flame, 
  Calendar, 
  ChevronRight, 
  Sparkles, 
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { useSkillStore, getChefLevelInfo } from '../store/useSkillStore';
import { daysUntilDue } from '../lib/srs';
import { CalendarClock, ListChecks } from 'lucide-react';`,
  `import { 
  Award, 
  Flame, 
  Calendar, 
  ChevronRight, 
  Sparkles, 
  ArrowRight,
  BookOpen,
  CalendarClock,
  ListChecks,
} from 'lucide-react';
import { useSkillStore, getChefLevelInfo } from '../store/useSkillStore';`
);
// remove unused daysUntilDue if not used
if (!dash.includes('daysUntilDue(')) {
  // already removed import in merge - good
}
fs.writeFileSync('src/views/Dashboard.tsx', dash);
console.log('dashboard imports merged');
