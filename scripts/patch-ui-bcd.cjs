const fs = require('fs');

// --- Pass cues into CinematicPlayer call sites ---
for (const file of [
  'src/views/Techniques.tsx',
  'src/views/Drills.tsx',
  'src/components/TechniqueCard.tsx',
]) {
  if (!fs.existsSync(file)) continue;
  let t = fs.readFileSync(file, 'utf8');
  // Add cues prop when video/image player used with technique object
  t = t.replace(
    /(<CinematicPlayer[\s\S]*?video=\{[^}]+\})(\s*\/>)/g,
    (m, open, close) => {
      if (open.includes('cues=')) return m;
      // try common patterns
      if (open.includes('activeTechObj')) {
        return open + '\n                                      cues={activeTechObj.cues}' + close;
      }
      if (open.includes('activeVideoTech')) {
        return open + '\n                    cues={activeVideoTech.cues}' + close;
      }
      if (open.includes('selectedNode')) {
        return open + '\n                    cues={selectedNode.cues}' + close;
      }
      return m;
    }
  );
  fs.writeFileSync(file, t);
  console.log('cues patch', file, t.includes('cues={'));
}

// --- Dashboard: inject Due Reviews section after KPI grid ---
let dash = fs.readFileSync('src/views/Dashboard.tsx', 'utf8');
if (!dash.includes('Due for Review')) {
  // ensure imports
  if (!dash.includes('getDueTechniques') && !dash.includes('isDue')) {
    dash = dash.replace(
      "import { useSkillStore, getChefLevelInfo } from '../store/useSkillStore';",
      "import { useSkillStore, getChefLevelInfo } from '../store/useSkillStore';\nimport { daysUntilDue } from '../lib/srs';\nimport { CalendarClock, ListChecks } from 'lucide-react';"
    );
  }
  // use store schedules
  dash = dash.replace(
    `const { 
    techniques, 
    sessions, 
    recipes, 
    xp, 
    levelUpOccurred, 
    dismissLevelUp, 
    isLoading 
  } = useSkillStore();`,
    `const { 
    techniques, 
    sessions, 
    recipes,
    schedules,
    xp, 
    levelUpOccurred, 
    dismissLevelUp, 
    isLoading,
    getDueTechniques,
  } = useSkillStore();`
  );

  const dueBlock = `
      {/* Due for review + upcoming schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <ListChecks className="w-4 h-4 text-kitchen-terracotta" />
            <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/40 tracking-wider">
              Due for Review
            </h3>
          </div>
          {(() => {
            const due = getDueTechniques().slice(0, 5);
            if (due.length === 0) {
              return (
                <p className="text-xs text-kitchen-brown/50">
                  Nothing due — complete a drill to start your spaced review queue.
                </p>
              );
            }
            return (
              <div className="space-y-2">
                {due.map((tech) => (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => navigate(\`/drills?techId=\${tech.id}\`)}
                    className="w-full text-left p-3 rounded-xl border border-kitchen-brown/10 bg-cream/70 hover:border-kitchen-terracotta/30 transition-all flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span className="text-[9px] font-bold uppercase text-kitchen-brown/40 block">{tech.category}</span>
                      <span className="text-xs font-bold text-kitchen-brown truncate block">{tech.name}</span>
                    </div>
                    <span className="text-[10px] font-black text-kitchen-terracotta shrink-0">
                      {tech.mastery === 0 && !tech.lastPracticedAt ? 'New' : 'Due'}
                    </span>
                  </button>
                ))}
              </div>
            );
          })()}
        </div>

        <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <CalendarClock className="w-4 h-4 text-kitchen-sage" />
            <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/40 tracking-wider">
              Scheduled Practice
            </h3>
          </div>
          {(() => {
            const upcoming = schedules
              .filter((s) => !s.completed)
              .sort((a, b) => a.plannedAt - b.plannedAt)
              .slice(0, 5);
            if (upcoming.length === 0) {
              return (
                <p className="text-xs text-kitchen-brown/50">
                  No scheduled drills. Plan one from the Drills page.
                </p>
              );
            }
            return (
              <div className="space-y-2">
                {upcoming.map((s) => {
                  const tech = techniques.find((t) => t.id === s.techniqueId);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => navigate(\`/drills?techId=\${s.techniqueId}\`)}
                      className="w-full text-left p-3 rounded-xl border border-kitchen-brown/10 bg-cream/70 hover:border-kitchen-sage/40 transition-all cursor-pointer"
                    >
                      <span className="text-xs font-bold text-kitchen-brown block">{tech?.name || 'Technique'}</span>
                      <span className="text-[10px] text-kitchen-brown/50">
                        {new Date(s.plannedAt).toLocaleString()} · {s.durationMin}m · {s.mode}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>
`;

  // Insert after KPI grid closing - look for "Main Charts"
  if (dash.includes('{/* Main Charts')) {
    dash = dash.replace('{/* Main Charts', dueBlock + '\n      {/* Main Charts');
    console.log('dashboard due injected');
  } else {
    console.log('dashboard insert point missing');
  }
  fs.writeFileSync('src/views/Dashboard.tsx', dash);
}

console.log('dashboard has Due', fs.readFileSync('src/views/Dashboard.tsx','utf8').includes('Due for Review'));
