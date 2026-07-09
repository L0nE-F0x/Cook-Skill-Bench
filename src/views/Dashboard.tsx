import React, { useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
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
import { useSkillStore, getChefLevelInfo } from '../store/useSkillStore';
import { calculateStreak } from '../lib/utils';
import { MasteryChart } from '../components/MasteryChart';
import { SessionLogItem } from '../components/SessionLogItem';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { 
    techniques, 
    sessions, 
    recipes,
    schedules,
    xp, 
    levelUpOccurred, 
    dismissLevelUp, 
    isLoading,
    getDueTechniques,
  } = useSkillStore();

  // Unlocked recipes challenges
  const unlockedChallenges = useMemo(() => {
    return recipes.filter((recipe) => {
      const parentTech = techniques.find(t => t.id === recipe.techniqueId);
      if (!parentTech) return false;
      return parentTech.mastery >= recipe.requiredMastery && !recipe.isCompleted;
    });
  }, [recipes, techniques]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-kitchen-terracotta"></div>
      </div>
    );
  }

  // Calculate statistics
  const averageMastery = techniques.length > 0 
    ? Math.round(techniques.reduce((sum, t) => sum + t.mastery, 0) / techniques.length) 
    : 0;

  const streak = calculateStreak(sessions.map(s => s.completedAt));

  // Determine a recommended technique (e.g., lowest non-zero mastery or first unpracticed technique)
  const getFocusRecommendation = () => {
    if (techniques.length === 0) return null;
    
    // 1st Priority: Unpracticed techniques (mastery === 0)
    const unpracticed = techniques.filter(t => t.mastery === 0);
    if (unpracticed.length > 0) {
      // Pick one randomly or first
      return unpracticed[0];
    }
    
    // 2nd Priority: Lowest mastery score
    const sortedByMastery = [...techniques].sort((a, b) => a.mastery - b.mastery);
    return sortedByMastery[0];
  };

  const recommendedTech = getFocusRecommendation();

  // Find 3 lowest mastery techniques for focus suggestions
  const focusAreas = [...techniques]
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 3);

  // Get recent 3 sessions
  const recentSessions = [...sessions]
    .sort((a, b) => b.completedAt - a.completedAt)
    .slice(0, 3);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-kitchen-brown text-cream p-6 rounded-3xl relative overflow-hidden shadow-md">
        <div className="absolute right-0 bottom-0 top-0 opacity-10 flex items-center justify-center pr-8 pointer-events-none">
          <Sparkles className="w-48 h-48" />
        </div>
        <div className="relative z-10 max-w-lg">
          <h2 className="text-2xl font-black tracking-tight text-kitchen-cream md:text-3xl">
            Cultivate Mastery.
          </h2>
          <p className="text-sm text-cream/70 mt-2">
            Build muscle memory and culinary instincts through short, deliberate practice. Stop collecting bookmarks, start drilling.
          </p>
          <div className="mt-4">
            <button
              onClick={() => navigate('/drills')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-kitchen-terracotta text-cream text-xs font-bold rounded-xl shadow-lg shadow-kitchen-terracotta/20 hover:bg-kitchen-terracotta/90 transition-all hover:translate-x-0.5 cursor-pointer"
            >
              <span>Begin Practice Session</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid of Key Performance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Chef Level */}
        <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-kitchen-terracotta/10 text-kitchen-terracotta rounded-xl">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-kitchen-brown/40 block">
                Chef Rank
              </span>
              <span className="text-xs font-black text-kitchen-brown leading-tight truncate block max-w-[130px]" title={getChefLevelInfo(xp).rank}>
                {getChefLevelInfo(xp).rank}
              </span>
            </div>
          </div>
          <div className="mt-3.5 space-y-1">
            <div className="flex justify-between items-center text-[9px] font-bold text-kitchen-brown/60 uppercase tracking-wider">
              <span>Level {getChefLevelInfo(xp).level}</span>
              <span>{xp} / {getChefLevelInfo(xp).xpForNextLevel} XP</span>
            </div>
            <div className="w-full bg-kitchen-brown/10 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-kitchen-terracotta h-full rounded-full transition-all duration-300"
                style={{ width: `${getChefLevelInfo(xp).levelProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Average Mastery */}
        <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-kitchen-sage/10 text-kitchen-sage rounded-xl">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-kitchen-brown/40 block">
              Average Mastery
            </span>
            <span className="text-2xl font-black text-kitchen-brown">{averageMastery}%</span>
          </div>
        </div>

        {/* Card 3: Streak */}
        <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl flex items-center gap-4 shadow-sm">
          <div className="p-3 bg-kitchen-terracotta/10 text-kitchen-terracotta rounded-xl">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-kitchen-brown/40 block">
              Practice Streak
            </span>
            <span className="text-2xl font-black text-kitchen-brown">
              {streak} {streak === 1 ? 'day' : 'days'}
            </span>
          </div>
        </div>

        {/* Card 4: Suggested Next Drill */}
        <div 
          onClick={() => recommendedTech && navigate(`/drills?techId=${recommendedTech.id}`)}
          className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl flex items-center justify-between gap-4 shadow-sm hover:border-kitchen-terracotta/25 cursor-pointer hover:shadow hover:scale-[1.01] transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-kitchen-yellow text-kitchen-brown/70 rounded-xl">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-kitchen-brown/40 block">
                Next Suggested Focus
              </span>
              <span className="text-xs font-black text-kitchen-brown leading-tight truncate block max-w-[130px]">
                {recommendedTech ? recommendedTech.name : 'None (Add techniques)'}
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-kitchen-brown/30 animate-pulse" />
        </div>
      </div>

      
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
                    onClick={() => navigate(`/drills?techId=${tech.id}`)}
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
                      onClick={() => navigate(`/drills?techId=${s.techniqueId}`)}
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

      {/* Main Charts & Recommendations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Progress Area Chart */}
        <div className="lg:col-span-2">
          <MasteryChart mode="dashboard" />
        </div>

        {/* Right Column: Focus Areas Recommendations */}
        <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/40 tracking-wider mb-3">
              Improvement Recommendations
            </h3>
            <div className="space-y-3">
              {focusAreas.map((tech) => (
                <div 
                  key={tech.id} 
                  onClick={() => navigate(`/drills?techId=${tech.id}`)}
                  className="p-3 bg-cream/70 border border-kitchen-brown/5 rounded-xl flex items-center justify-between cursor-pointer hover:border-kitchen-terracotta/20 hover:bg-cream/90 transition-all group"
                >
                  <div className="min-w-0">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-kitchen-brown/35 block">
                      {tech.category}
                    </span>
                    <span className="text-xs font-bold text-kitchen-brown truncate block max-w-[150px]">
                      {tech.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs font-bold text-kitchen-brown/60">
                      {tech.mastery}%
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-kitchen-brown/20 group-hover:text-kitchen-terracotta transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-kitchen-brown/5 pt-4">
            <Link 
              to="/techniques" 
              className="text-xs font-bold text-kitchen-terracotta flex items-center gap-1 hover:underline"
            >
              <span>Explore full techniques graph</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Activity Logbook Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/40 tracking-wider">
            Recent Practice Sessions
          </h3>
          {sessions.length > 3 && (
            <Link 
              to="/logbook" 
              className="text-xs font-bold text-kitchen-terracotta flex items-center gap-0.5 hover:underline"
            >
              <span>View Logbook</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          )}
        </div>

        {recentSessions.length === 0 ? (
          <div className="bg-cream/40 border-2 border-dashed border-kitchen-brown/10 p-8 rounded-2xl text-center">
            <BookOpen className="w-8 h-8 text-kitchen-brown/20 mx-auto mb-2" />
            <p className="text-xs text-kitchen-brown/50 font-medium">
              You haven't completed any drills yet.
            </p>
            <p className="text-[10px] text-kitchen-brown/40 mt-1">
              Select a technique and complete a 5-30 minute session to see it in your logbook.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {recentSessions.map((session) => (
              <SessionLogItem key={session.id} session={session} />
            ))}
          </div>
        )}
      </div>

      {/* Unlocked Capstone Challenges Section */}
      {unlockedChallenges.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/40 tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-kitchen-terracotta animate-pulse" />
              <span>Unlocked Capstone Challenges</span>
            </h3>
            <span className="text-[10px] text-kitchen-sage bg-kitchen-sage/10 px-2 py-0.5 rounded-full font-extrabold">
              {unlockedChallenges.length} Active Challenges
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {unlockedChallenges.map((recipe) => (
              <div 
                key={recipe.id}
                className="bg-cream/45 border border-kitchen-sage/20 hover:border-kitchen-sage/40 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[9px] font-black uppercase tracking-widest text-kitchen-terracotta">
                      {recipe.cuisine} • {recipe.difficulty}
                    </span>
                    <span className="text-[10px] font-extrabold text-kitchen-sage bg-kitchen-sage/10 px-2 py-0.5 rounded">
                      +{recipe.xpReward} XP
                    </span>
                  </div>
                  <h4 className="text-sm font-black text-kitchen-brown mt-1.5">
                    {recipe.name}
                  </h4>
                  <p className="text-[11px] text-kitchen-brown/65 mt-1 leading-normal font-medium">
                    {recipe.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-kitchen-brown/5 flex items-center justify-between">
                  <span className="text-[10px] text-kitchen-brown/40 font-bold">
                    Prerequisite technique mastered
                  </span>
                  <button
                    onClick={() => {
                      const startDrillAction = useSkillStore.getState().startDrill;
                      startDrillAction(recipe.techniqueId, 30, 'untimed', recipe.id);
                      navigate('/drills');
                    }}
                    className="px-3.5 py-1.5 bg-kitchen-sage hover:bg-kitchen-sage/95 text-cream rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    Cook Challenge
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Level-Up Celebration Modal */}
      {levelUpOccurred !== null && (
        <div className="fixed inset-0 bg-kitchen-brown/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-cream border-2 border-kitchen-yellow p-8 rounded-3xl w-full max-w-sm text-center shadow-2xl relative animate-scale-in">
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-kitchen-yellow p-4 rounded-full border border-kitchen-brown/20 shadow-md">
              <Sparkles className="w-10 h-10 text-kitchen-terracotta animate-pulse" />
            </div>
            
            <div className="mt-4 space-y-4">
              <span className="text-[10px] uppercase font-black tracking-widest text-kitchen-terracotta">
                Culinary Milestone Reached!
              </span>
              <h3 className="text-2xl font-black text-kitchen-brown">
                Chef Level Up! 🎉
              </h3>
              
              <div className="py-4 bg-kitchen-brown/5 rounded-2xl border border-kitchen-brown/10 space-y-1">
                <span className="text-xs font-bold text-kitchen-brown/55 uppercase tracking-wider block">
                  New Title
                </span>
                <span className="text-lg font-black text-kitchen-terracotta">
                  {getChefLevelInfo(xp).rank}
                </span>
                <span className="text-xs font-bold text-kitchen-sage bg-kitchen-sage/15 px-2.5 py-0.5 rounded-full inline-block mt-1">
                  Level {levelUpOccurred}
                </span>
              </div>
              
              <p className="text-xs text-kitchen-brown/65 leading-relaxed font-medium">
                Your technique mastery and kitchen output has elevated your standing. Keep cooking to reach higher culinary ranks!
              </p>
              
              <button
                onClick={dismissLevelUp}
                className="w-full py-3 bg-kitchen-brown text-cream font-bold rounded-xl shadow-lg hover:bg-kitchen-terracotta transition-all cursor-pointer active:scale-95"
              >
                Let's Keep Cooking!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
