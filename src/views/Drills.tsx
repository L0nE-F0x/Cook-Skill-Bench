import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Play, 
  Timer as TimerIcon, 
  Star, 
  Check, 
  BookMarked,
  BookOpen
} from 'lucide-react';
import { useSkillStore } from '../store/useSkillStore';
import { Timer } from '../components/Timer';
import { CinematicPlayer } from '../components/CinematicPlayer';

export const Drills: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTechId = searchParams.get('techId');

  const { 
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
  } = useSkillStore();

  // Scheduler Form State
  const [selectedTechId, setSelectedTechId] = useState('');
  const [durationMin, setDurationMin] = useState(15);
  const [mode, setMode] = useState<'timed' | 'untimed'>('timed');
  const [selectedRecipeId, setSelectedRecipeId] = useState('');

  // Post-drill rating state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [finalNotes, setFinalNotes] = useState('');

  // Drill guidelines and checkable list state
  const [isGuideOpen, setIsGuideOpen] = useState(true);
  const [checkedFocus, setCheckedFocus] = useState<Record<string, boolean>>({});
  const [showMotion, setShowMotion] = useState(false);
  const [rubricSetup, setRubricSetup] = useState(4);
  const [rubricExecution, setRubricExecution] = useState(4);
  const [rubricFinish, setRubricFinish] = useState(4);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('18:00');

  // Reset checklist and motion loop when active drill changes
  useEffect(() => {
    if (activeDrill) {
      setCheckedFocus({});
      setShowMotion(false);
    }
  }, [activeDrill?.techniqueId]);

  // Set default selection based on URL or first available technique
  useEffect(() => {
    if (techniques.length > 0) {
      if (urlTechId && techniques.some(t => t.id === urlTechId)) {
        setSelectedTechId(urlTechId);
      } else if (!selectedTechId) {
        setSelectedTechId(techniques[0].id);
      }
    }
  }, [techniques, urlTechId, selectedTechId]);

  // Sync post-drill final notes with notes typed during countdown
  useEffect(() => {
    if (activeDrill && activeDrill.status === 'completed') {
      setFinalNotes(activeDrill.notes);
    }
  }, [activeDrill]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-kitchen-terracotta"></div>
      </div>
    );
  }

  const selectedTechniqueObj = techniques.find(t => t.id === selectedTechId);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTechId) return;
    startDrill(selectedTechId, mode === 'timed' ? durationMin : 30, mode, selectedRecipeId || undefined);
    // Clear URL param if present so it doesn't pollute scheduler state
    if (urlTechId) {
      setSearchParams({});
    }
  };

  const handleSave = async () => {
    const techForSave = activeDrill
      ? techniques.find((t) => t.id === activeDrill.techniqueId)
      : null;
    const focusKeys = Object.keys(checkedFocus);
    const focusTotal = techForSave?.focusPoints?.length ?? focusKeys.length;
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
    const plannedAt = new Date(`${scheduleDate}T${scheduleTime || '12:00'}`).getTime();
    await addSchedule(selectedTechId, plannedAt, durationMin, mode);
    setScheduleDate('');
  };

  // Resolve active technique info
  const activeTechObj = activeDrill 
    ? techniques.find(t => t.id === activeDrill.techniqueId)
    : null;

  const activeRecipeObj = activeDrill?.recipeId
    ? recipes.find(r => r.id === activeDrill.recipeId)
    : null;

  // Prerequisite hints for active focus screen
  const activePrereqNames = activeTechObj
    ? activeTechObj.prerequisites
        .map(id => techniques.find(t => t.id === id)?.name)
        .filter(Boolean) as string[]
    : [];

  return (
    <div className="space-y-6">
      {!activeDrill ? (
        // ---------------- SCHEDULER VIEW ----------------
        <div className="max-w-xl mx-auto space-y-6 animate-fade-in">
          <div>
            <h2 className="text-xl font-black text-kitchen-brown">Schedule Practice Drill</h2>
            <p className="text-xs text-kitchen-brown/60">
              Pick a technique and time duration. Develop muscle memory through deliberate, structured focus.
            </p>
          </div>

          <form onSubmit={handleStart} className="bg-cream/50 border border-kitchen-brown/10 p-6 rounded-3xl space-y-5 shadow-sm">
            {/* Technique Picker */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
                Select Cooking Technique
              </label>
              <select
                value={selectedTechId}
                onChange={(e) => {
                  setSelectedTechId(e.target.value);
                  setSelectedRecipeId('');
                }}
                className="w-full px-4 py-3 bg-cream border border-kitchen-brown/15 rounded-xl text-xs font-semibold text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40"
              >
                {techniques.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.category}) — {t.mastery}% Mastery
                  </option>
                ))}
              </select>
            </div>

            {/* Mode Selector */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
                Practice Mode
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMode('timed');
                    setSelectedRecipeId('');
                  }}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    mode === 'timed'
                      ? 'bg-kitchen-brown text-cream border-kitchen-brown shadow-sm scale-[1.01]'
                      : 'bg-cream/45 text-kitchen-brown/65 border-kitchen-brown/10 hover:bg-cream/70'
                  }`}
                >
                  <TimerIcon className="w-4 h-4" />
                  <span>Timed Focus Drill</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('untimed')}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    mode === 'untimed'
                      ? 'bg-kitchen-brown text-cream border-kitchen-brown shadow-sm scale-[1.01]'
                      : 'bg-cream/45 text-kitchen-brown/65 border-kitchen-brown/10 hover:bg-cream/70'
                  }`}
                >
                  <BookMarked className="w-4 h-4" />
                  <span>Untimed Recipe Tracker</span>
                </button>
              </div>
            </div>

            {/* Mode Description / Controls */}
            {mode === 'timed' ? (
              /* Duration Slider */
              <div className="space-y-4 pt-2 border-t border-kitchen-brown/5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50">
                    Duration (Minutes)
                  </label>
                  <span className="text-sm font-black text-kitchen-terracotta bg-kitchen-terracotta/10 px-3 py-1 rounded-xl">
                    {durationMin} Minutes
                  </span>
                </div>

                <input
                  type="range"
                  min="5"
                  max="30"
                  step="5"
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                  className="w-full h-1.5 bg-kitchen-brown/10 rounded-lg appearance-none cursor-pointer accent-kitchen-terracotta focus:outline-none"
                />

                {/* Preset buttons */}
                <div className="grid grid-cols-5 gap-1.5">
                  {[5, 10, 15, 20, 30].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDurationMin(preset)}
                      className={`py-2 text-[10px] font-bold rounded-xl border transition-all cursor-pointer ${
                        durationMin === preset
                          ? 'bg-kitchen-brown text-cream border-kitchen-brown shadow-sm'
                          : 'bg-cream/40 text-kitchen-brown/60 border-kitchen-brown/10 hover:bg-cream/70'
                      }`}
                    >
                      {preset}m
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Untimed controls */
              <div className="space-y-4 pt-3 border-t border-kitchen-brown/5">
                <div className="p-3.5 bg-kitchen-sage/5 border border-kitchen-sage/10 rounded-2xl text-[11px] leading-relaxed text-kitchen-brown/70 font-medium">
                  <strong className="text-kitchen-sage block mb-1">Untimed Chef Mode</strong>
                  Tracks cooking times using a count-up stopwatch. Ideal for recipes requiring hours of simmering, roasting, baking, or fermenting. Check off steps as you go.
                </div>

                {/* Recipe Selector */}
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
                    Choose Capstone Recipe Challenge (Optional)
                  </label>
                  <select
                    value={selectedRecipeId}
                    onChange={(e) => setSelectedRecipeId(e.target.value)}
                    className="w-full px-4 py-3 bg-cream border border-kitchen-brown/15 rounded-xl text-xs font-semibold text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40"
                  >
                    <option value="">General Technique Practice (No recipe)</option>
                    {recipes
                      .filter((r) => r.techniqueId === selectedTechId)
                      .map((r) => {
                        const isUnlocked = selectedTechniqueObj ? selectedTechniqueObj.mastery >= r.requiredMastery : false;
                        return (
                          <option key={r.id} value={r.id} disabled={!isUnlocked}>
                            {r.name} {isUnlocked ? '' : `🔒 (Requires ${r.requiredMastery}% mastery)`}
                          </option>
                        );
                      })}
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!selectedTechId}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-kitchen-terracotta text-cream font-bold rounded-2xl shadow-lg shadow-kitchen-terracotta/10 hover:bg-kitchen-terracotta/90 transition-all cursor-pointer active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start {mode === 'timed' ? 'Practice Timer' : 'Recipe Tracker'}</span>
            </button>
          </form>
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

        </div>
      ) : (
        // ---------------- ACTIVE TIMED PRACTICE SCREEN ----------------
        <div className="fixed inset-0 bg-cream z-50 overflow-y-auto flex flex-col justify-between">
          {/* Header */}
          <header className="p-4 md:p-6 border-b border-kitchen-brown/5 flex items-center justify-between bg-cream/80 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-kitchen-terracotta/10 text-kitchen-terracotta rounded-xl">
                <TimerIcon className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                  Deliberate Practice Focus
                </span>
                <h3 className="text-base font-black text-kitchen-brown leading-tight">
                  {activeTechObj?.name || 'Kitchen Drill'}
                </h3>
              </div>
            </div>

            {activeDrill.status !== 'completed' && (
              <button
                onClick={() => {
                  if (window.confirm('Discard current practice progress? Logs will not be recorded.')) {
                    cancelDrill();
                  }
                }}
                className="px-4 py-2 border border-red-200 hover:bg-red-50 text-red-500 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Cancel Session
              </button>
            )}
          </header>

          {/* Active timer and live notebook panels */}
          <div className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Left: Interactive Circular Timer & Checklist */}
            <div className="flex flex-col items-center justify-center bg-cream border border-kitchen-brown/5 p-6 rounded-3xl shadow-sm w-full">
              <Timer />

              {/* Recipe Milestones Checklist */}
              {activeDrill.status !== 'completed' && activeRecipeObj && (
                <div className="w-full mt-6 bg-cream border border-kitchen-sage/20 p-4 rounded-2xl shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-black tracking-widest text-kitchen-sage block">
                      Recipe Challenge Milestones
                    </span>
                    <span className="text-[9px] font-bold text-kitchen-terracotta bg-kitchen-terracotta/5 px-2 py-0.5 rounded">
                      +{activeRecipeObj.xpReward} XP Reward
                    </span>
                  </div>
                  
                  <div className="space-y-1.5">
                    {activeRecipeObj.milestones.map((step, index) => {
                      const isChecked = !!activeDrill.milestoneChecked?.[index];
                      return (
                        <div 
                          key={index}
                          onClick={() => toggleMilestone(index)}
                          className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-kitchen-sage/5 cursor-pointer text-xs transition-colors"
                        >
                          <div className={`w-4.5 h-4.5 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                            isChecked 
                              ? 'border-kitchen-sage bg-kitchen-sage text-cream' 
                              : 'border-kitchen-brown/20 bg-cream'
                          }`}>
                            {isChecked && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <span className={`font-semibold transition-all leading-snug ${isChecked ? 'text-kitchen-brown/50 line-through font-normal' : 'text-kitchen-brown'}`}>
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-[9px] font-bold text-kitchen-brown/45 pt-1.5 border-t border-kitchen-brown/5 flex justify-between">
                    <span>Complete all milestones before finishing</span>
                    <span className="text-kitchen-sage font-black">
                      {Object.values(activeDrill.milestoneChecked || {}).filter(Boolean).length} / {activeRecipeObj.milestones.length} completed
                    </span>
                  </div>
                </div>
              )}

              {/* Interactive Focus Checklist */}
              {activeDrill.status !== 'completed' && activeTechObj && activeTechObj.focusPoints.length > 0 && (
                <div className="w-full mt-6 bg-cream border border-kitchen-brown/10 p-4 rounded-2xl shadow-sm space-y-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/45 block">
                    Interactive Drill Goals
                  </span>
                  <div className="space-y-1.5">
                    {activeTechObj.focusPoints.map((point, index) => {
                      const isChecked = !!checkedFocus[point];
                      return (
                        <div 
                          key={index}
                          onClick={() => setCheckedFocus(prev => ({ ...prev, [point]: !isChecked }))}
                          className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-kitchen-brown/5 cursor-pointer text-xs transition-colors"
                        >
                          <div className={`w-4.5 h-4.5 rounded-lg border flex items-center justify-center transition-all ${
                            isChecked 
                              ? 'border-kitchen-sage bg-kitchen-sage text-cream' 
                              : 'border-kitchen-brown/20 bg-cream'
                          }`}>
                            {isChecked && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <span className={`font-semibold transition-all ${isChecked ? 'text-kitchen-brown/50 line-through' : 'text-kitchen-brown'}`}>
                            {point}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-[9px] font-bold text-kitchen-brown/40 pt-1 border-t border-kitchen-brown/5 flex justify-between">
                    <span>Mark goals off as you execute them</span>
                    <span className="text-kitchen-sage">
                      {Object.values(checkedFocus).filter(Boolean).length} / {activeTechObj.focusPoints.length} completed
                    </span>
                  </div>
                </div>
              )}
              
              {/* Display Prerequisite Helpers */}
              {activeDrill.status !== 'completed' && activePrereqNames.length > 0 && (
                <div className="mt-4 p-3 bg-kitchen-yellow/30 border border-kitchen-yellow/85 rounded-2xl flex gap-2.5 w-full text-[10px] leading-relaxed text-kitchen-brown/70">
                  <BookMarked className="w-4 h-4 text-kitchen-terracotta shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-kitchen-brown block mb-0.5">Prerequisite Tips</span>
                    Focus on foundational alignment: <strong>{activePrereqNames.join(', ')}</strong>. Keep movements steady.
                  </div>
                </div>
              )}
            </div>

            {/* Right: Live Notes & Drill Guide panel */}
            <div className="h-full flex flex-col justify-center gap-4">
              {activeDrill.status !== 'completed' ? (
                <>
                  {/* Collapsible Drill Guide */}
                  {activeTechObj && (
                    <div className="bg-cream border border-kitchen-brown/10 rounded-2xl overflow-hidden shadow-sm">
                      <div 
                        onClick={() => setIsGuideOpen(!isGuideOpen)}
                        className="p-3 bg-kitchen-brown/5 flex items-center justify-between cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-kitchen-terracotta" />
                          <span className="text-[10px] font-bold text-kitchen-brown uppercase tracking-wider">
                            Step-by-Step Drill Guide
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-kitchen-terracotta hover:underline">
                          {isGuideOpen ? 'Hide Guide' : 'Show Guide'}
                        </span>
                      </div>

                      {isGuideOpen && (
                        <div className="p-4 border-t border-kitchen-brown/5 space-y-4 max-h-[220px] overflow-y-auto custom-scrollbar">
                          {/* Image/Cinematic Loop and Description */}
                          <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-kitchen-brown/40 w-full">
                              <span>Practice Illustration</span>
                              <div className="flex items-center gap-1 bg-kitchen-brown/5 p-0.5 rounded-lg border border-kitchen-brown/10 shadow-inner select-none cursor-pointer" onClick={() => setShowMotion(!showMotion)}>
                                <span className={`px-1.5 py-0.5 rounded text-[8px] transition-all font-black ${!showMotion ? 'bg-cream text-kitchen-brown shadow-sm' : 'text-kitchen-brown/65'}`}>
                                  Photo
                                </span>
                                <span className={`px-1.5 py-0.5 rounded text-[8px] transition-all font-black ${showMotion ? 'bg-cream text-kitchen-brown shadow-sm' : 'text-kitchen-brown/65'}`}>
                                  Motion
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3 items-start w-full">
                              {activeTechObj.image && (
                                <div className="w-full sm:w-44 shrink-0">
                                  {showMotion ? (
                                    <CinematicPlayer 
                                      image={activeTechObj.image} 
                                      name={activeTechObj.name} 
                                      instructions={activeTechObj.instructions}
                                      video={activeTechObj.video}
                                      cues={activeTechObj.cues}
                                    />
                                  ) : (
                                    <img 
                                      src={activeTechObj.image} 
                                      alt={activeTechObj.name} 
                                      className="w-full h-24 object-cover rounded-xl border border-kitchen-brown/10 shadow-sm"
                                    />
                                  )}
                                </div>
                              )}
                              <p className="text-[11px] text-kitchen-brown/70 leading-relaxed italic">
                                {activeTechObj.description}
                              </p>
                            </div>
                          </div>

                          {/* Steps list */}
                          <div className="space-y-2 border-t border-kitchen-brown/5 pt-3">
                            {activeTechObj.instructions.map((step, idx) => (
                              <div key={idx} className="flex gap-2 text-[11px] text-kitchen-brown/85 leading-relaxed">
                                <span className="font-extrabold text-kitchen-terracotta select-none">{idx + 1}.</span>
                                <p>{step}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Notes Capture Panel */}
                  <div className="bg-cream border border-kitchen-brown/5 p-5 rounded-3xl shadow-sm flex-1 flex flex-col justify-between min-h-[160px]">
                    <div className="space-y-2 flex-1 flex flex-col">
                      <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/40 block flex items-center gap-1.5">
                        <span>Live Practice Journal</span>
                        <span className="px-1.5 py-0.5 bg-kitchen-sage/20 text-kitchen-sage text-[8px] font-black rounded uppercase tracking-widest animate-pulse">Auto-saves</span>
                      </label>
                      <textarea
                        value={activeDrill.notes}
                        onChange={(e) => updateDrillNotes(e.target.value)}
                        placeholder="Type kitchen notes as you practice..."
                        className="w-full flex-1 min-h-[100px] mt-2 p-4 bg-cream border border-kitchen-brown/10 rounded-2xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 placeholder-kitchen-brown/30 font-medium resize-none shadow-inner"
                      />
                    </div>
                  </div>
                </>
              ) : (
                // TIMER FINISHED: SUBMIT / RATING STEP
                <div className="space-y-5 bg-cream border border-kitchen-brown/10 p-6 rounded-3xl shadow-md flex-1 flex flex-col justify-between animate-scale-in">
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-base font-extrabold text-kitchen-brown">
                        {activeRecipeObj ? `Rate Challenge: ${activeRecipeObj.name}` : 'Rate Your Deliberate Practice'}
                      </h4>
                      <p className="text-[10px] text-kitchen-brown/50 font-medium">
                        {activeRecipeObj 
                          ? `Log details for your ${activeRecipeObj.cuisine} recipe challenge. Awarded +${activeRecipeObj.xpReward} XP.` 
                          : 'Score your precision, execution, and masterfulness. Mastery scores adapt to your ratings.'}
                      </p>
                    </div>

                    {/* Rubric */}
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
                      </span>
                      <div className="flex items-center gap-2 py-2">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const isGold = hoverRating !== null ? star <= hoverRating : star <= rating;
                          return (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setRating(star)}
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(null)}
                              className="p-1 rounded-lg hover:bg-kitchen-brown/5 transition-all text-kitchen-brown/20 cursor-pointer"
                            >
                              <Star 
                                className={`w-8 h-8 transition-transform active:scale-90 ${
                                  isGold 
                                    ? 'text-kitchen-terracotta fill-kitchen-terracotta scale-105' 
                                    : 'text-kitchen-brown/25'
                                }`} 
                              />
                            </button>
                          );
                        })}
                        <span className="ml-3 text-xs font-black text-kitchen-brown bg-kitchen-terracotta/10 px-3 py-1 rounded-xl">
                          {rating === 5 
                            ? 'Excellent execution (5/5)' 
                            : rating === 4 
                              ? 'Good repeatability (4/5)' 
                              : rating === 3 
                                ? 'Average outcome (3/5)' 
                                : rating === 2 
                                  ? 'Weak technique control (2/5)' 
                                  : 'Failed setup (1/5)'}
                        </span>
                      </div>
                    </div>

                    {/* Review Notes */}
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                        Review & Expand Journal Notes
                      </label>
                      <textarea
                        value={finalNotes}
                        onChange={(e) => setFinalNotes(e.target.value)}
                        placeholder="Add concluding reflections, heat settings, or tips for your next practice run..."
                        className="w-full h-32 p-3 bg-cream border border-kitchen-brown/10 rounded-2xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 placeholder-kitchen-brown/30 font-medium resize-none shadow-inner"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 border-t border-kitchen-brown/5 pt-4">
                    <button
                      onClick={() => {
                        if (window.confirm('Discard this practice session? Notes and timer progress will be lost.')) {
                          cancelDrill();
                        }
                      }}
                      className="px-5 py-2.5 border border-kitchen-brown/10 hover:bg-kitchen-brown/5 text-xs font-bold rounded-xl text-kitchen-brown transition-colors cursor-pointer"
                    >
                      Discard Drill
                    </button>
                    <button
                      onClick={handleSave}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-kitchen-sage hover:bg-kitchen-sage/95 text-cream font-bold text-xs rounded-xl shadow-lg shadow-kitchen-sage/10 transition-all cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Complete & Log Practice</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer branding */}
          <footer className="p-4 border-t border-kitchen-brown/5 text-center text-[10px] text-kitchen-brown/40 font-medium">
            Cook Skill Bench Practice focus system • Develop culinary mastery through timed iterations.
          </footer>
        </div>
      )}
    </div>
  );
};
