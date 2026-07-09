const fs = require('fs');
let drills = fs.readFileSync('src/views/Drills.tsx', 'utf8');

// Import schedule actions and Calendar
if (!drills.includes('addSchedule')) {
  drills = drills.replace(
    `const { 
    techniques, 
    recipes,
    activeDrill, 
    startDrill, 
    updateDrillNotes, 
    completeDrill, 
    cancelDrill,
    toggleMilestone,
    isLoading 
  } = useSkillStore();`,
    `const { 
    techniques, 
    recipes,
    schedules,
    activeDrill, 
    startDrill, 
    updateDrillNotes, 
    completeDrill, 
    cancelDrill,
    toggleMilestone,
    addSchedule,
    removeSchedule,
    isLoading 
  } = useSkillStore();`
  );
}

// State for rubric + schedule
if (!drills.includes('rubricSetup')) {
  drills = drills.replace(
    'const [showMotion, setShowMotion] = useState(false);',
    `const [showMotion, setShowMotion] = useState(false);
  const [rubricSetup, setRubricSetup] = useState(4);
  const [rubricExecution, setRubricExecution] = useState(4);
  const [rubricFinish, setRubricFinish] = useState(4);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('18:00');`
  );
}

// handleSave with checklist + rubric
drills = drills.replace(
  `const handleSave = async () => {
    await completeDrill(rating, finalNotes);
    setRating(5);
    setFinalNotes('');
    navigate('/logbook');
  };`,
  `const handleSave = async () => {
    const focusKeys = Object.keys(checkedFocus);
    const focusTotal = activeTechObj?.focusPoints?.length ?? focusKeys.length;
    const focusCompleted = Object.values(checkedFocus).filter(Boolean).length;
    const checklistPct = focusTotal > 0 ? focusCompleted / focusTotal : 1;
    const rubric = { setup: rubricSetup, execution: rubricExecution, finish: rubricFinish };
    const avgRubric = Math.round((rubricSetup + rubricExecution + rubricFinish) / 3);
    await completeDrill(avgRubric || rating, finalNotes, rubric, checklistPct);
    setRating(5);
    setFinalNotes('');
    setRubricSetup(4);
    setRubricExecution(4);
    setRubricFinish(4);
    navigate('/logbook');
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTechId || !scheduleDate) return;
    const plannedAt = new Date(\`\${scheduleDate}T\${scheduleTime || '12:00'}\`).getTime();
    await addSchedule(selectedTechId, plannedAt, durationMin, mode);
    setScheduleDate('');
  };`
);

// Inject schedule UI and rubric UI if not present
if (!drills.includes('Schedule for later')) {
  // After form Start button area - find "Start Practice" or submit button
  const marker = 'Begin Practice Session';
  // try common CTA
  let inserted = false;
  if (drills.includes('type="submit"') && drills.includes('Schedule Practice Drill')) {
    // After the form closing of scheduler - look for end of form before active drill
    const formEnd = drills.indexOf('</form>');
    if (formEnd > 0) {
      const scheduleCard = `
          {/* Schedule for later */}
          <div className="bg-cream/50 border border-kitchen-brown/10 p-6 rounded-3xl space-y-4 shadow-sm">
            <div>
              <h3 className="text-sm font-black text-kitchen-brown">Schedule for later</h3>
              <p className="text-[10px] text-kitchen-brown/50">Plan a deliberate practice block on your calendar.</p>
            </div>
            <form onSubmit={handleSchedule} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div className="space-y-1">
                <label className="text-[9px] uppercase font-bold text-kitchen-brown/50">Date</label>
                <input type="date" required value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full px-3 py-2 bg-cream border border-kitchen-brown/15 rounded-xl text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase font-bold text-kitchen-brown/50">Time</label>
                <input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)}
                  className="w-full px-3 py-2 bg-cream border border-kitchen-brown/15 rounded-xl text-xs" />
              </div>
              <button type="submit" className="py-2.5 bg-kitchen-sage text-cream text-xs font-bold rounded-xl cursor-pointer">
                Add to schedule
              </button>
            </form>
            {schedules.filter(s => !s.completed).length > 0 && (
              <ul className="space-y-1.5 border-t border-kitchen-brown/5 pt-3">
                {schedules.filter(s => !s.completed).slice(0, 5).map(s => {
                  const tech = techniques.find(t => t.id === s.techniqueId);
                  return (
                    <li key={s.id} className="flex items-center justify-between text-[11px] text-kitchen-brown/70">
                      <span>{tech?.name} · {new Date(s.plannedAt).toLocaleString()}</span>
                      <button type="button" onClick={() => removeSchedule(s.id)} className="text-red-500 text-[10px] font-bold cursor-pointer">Remove</button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
`;
      drills = drills.slice(0, formEnd + 7) + scheduleCard + drills.slice(formEnd + 7);
      inserted = true;
    }
  }
  console.log('schedule UI', inserted);
}

if (!drills.includes('Rubric: Setup')) {
  // Before star rating grid in post-drill
  drills = drills.replace(
    `{/* Star Rating Grid */}
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                        Rating (1 - 5 Stars)
                      </span>`,
    `{/* Rubric */}
                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                        Rubric (Setup / Execution / Finish)
                      </span>
                      {[
                        { label: 'Setup', v: rubricSetup, set: setRubricSetup },
                        { label: 'Execution', v: rubricExecution, set: setRubricExecution },
                        { label: 'Finish', v: rubricFinish, set: setRubricFinish },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center gap-2">
                          <span className="text-[10px] font-bold w-20 text-kitchen-brown/60">{row.label}</span>
                          <input type="range" min={1} max={5} step={1} value={row.v}
                            onChange={(e) => row.set(Number(e.target.value))}
                            className="flex-1 accent-kitchen-terracotta" />
                          <span className="text-xs font-black text-kitchen-terracotta w-6">{row.v}</span>
                        </div>
                      ))}
                    </div>

                    {/* Star Rating Grid */}
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                        Overall feel (1 - 5)
                      </span>`
  );
  console.log('rubric UI', drills.includes('Rubric: Setup') || drills.includes('Rubric (Setup'));
}

fs.writeFileSync('src/views/Drills.tsx', drills);
console.log('drills handleSave rubric', drills.includes('checklistPct'));
console.log('addSchedule', drills.includes('addSchedule'));
