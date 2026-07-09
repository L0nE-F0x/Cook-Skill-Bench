import React, { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ChefHat, 
  Flame, 
  Timer, 
  BookOpen, 
  TrendingUp, 
  Play, 
  Pause,
  ChevronRight
} from 'lucide-react';
import { useSkillStore, getChefLevelInfo } from '../store/useSkillStore';
import { calculateStreak } from '../lib/utils';
import { requestScreenWakeLock, releaseScreenWakeLock, type WakeLockSentinelLike } from '../lib/drillState';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { 
    techniques, 
    sessions, 
    activeDrill, 
    preferences, 
    xp,
    loadData, 
    pauseDrill, 
    resumeDrill, 
    tickDrill,
    setPreferences
  } = useSkillStore();

  // Load database on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Sync preference view on route change
  useEffect(() => {
    const viewName = location.pathname.substring(1) || 'dashboard';
    if (preferences.lastActiveView !== viewName) {
      setPreferences({ lastActiveView: viewName });
    }
  }, [location.pathname, preferences.lastActiveView, setPreferences]);

  // Run drill timer tick when running
  useEffect(() => {
    let interval: number | undefined;
    if (activeDrill && activeDrill.status === 'running') {
      interval = setInterval(() => {
        tickDrill();
      }, 1000) as unknown as number;
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeDrill, tickDrill]);

  // Keep screen awake while a drill is actively running (Wake Lock API when supported)
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  useEffect(() => {
    let cancelled = false;

    const acquire = async () => {
      if (activeDrill?.status === 'running') {
        const sentinel = await requestScreenWakeLock();
        if (cancelled) {
          await releaseScreenWakeLock(sentinel);
          return;
        }
        // Release any previous sentinel first
        await releaseScreenWakeLock(wakeLockRef.current);
        wakeLockRef.current = sentinel;
      } else {
        await releaseScreenWakeLock(wakeLockRef.current);
        wakeLockRef.current = null;
      }
    };

    void acquire();

    return () => {
      cancelled = true;
      void releaseScreenWakeLock(wakeLockRef.current);
      wakeLockRef.current = null;
    };
  }, [activeDrill?.status]);

  // Calculate statistics for header
  const averageMastery = techniques.length > 0 
    ? Math.round(techniques.reduce((sum, t) => sum + t.mastery, 0) / techniques.length) 
    : 0;

  const streak = calculateStreak(sessions.map(s => s.completedAt));

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Techniques', path: '/techniques', icon: ChefHat },
    { name: 'Drills', path: '/drills', icon: Timer },
    { name: 'Logbook', path: '/logbook', icon: BookOpen },
    { name: 'Progress', path: '/progress', icon: TrendingUp },
  ];

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const activeTechniqueName = activeDrill 
    ? techniques.find(t => t.id === activeDrill.techniqueId)?.name || 'Drill'
    : '';

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-cream text-kitchen-brown">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-kitchen-brown text-cream border-r border-kitchen-brown/10 shrink-0">
        <div className="p-6 border-b border-cream/10">
          <h1 className="text-xl font-extrabold tracking-tight flex items-center gap-2 text-kitchen-terracotta">
            <ChefHat className="w-6 h-6 animate-pulse" />
            <span>Cook Skill Bench</span>
          </h1>
          <p className="text-xs text-cream/60 mt-1">Master Repeatable Technique</p>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/' && location.pathname.startsWith(item.path));
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-kitchen-terracotta text-cream shadow-md shadow-kitchen-terracotta/20 scale-[1.02]' 
                    : 'text-cream/80 hover:bg-cream/10 hover:text-cream'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Chef Level & Rank Progress */}
        <div className="p-4 border-t border-cream/10 bg-cream/5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <span className="block text-[8px] uppercase tracking-widest text-cream/40 font-black">Chef Standing</span>
              <span className="text-xs font-bold text-cream block leading-tight truncate max-w-[140px]" title={getChefLevelInfo(xp).rank}>
                {getChefLevelInfo(xp).rank}
              </span>
            </div>
            <span className="px-2 py-0.5 bg-kitchen-terracotta text-cream rounded-full text-[9px] font-black">
              Lvl {getChefLevelInfo(xp).level}
            </span>
          </div>
          
          <div className="space-y-1">
            <div className="w-full bg-cream/15 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-kitchen-terracotta h-full rounded-full transition-all duration-300"
                style={{ width: `${getChefLevelInfo(xp).levelProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-[8px] font-bold text-cream/50 uppercase tracking-wider">
              <span>{xp} XP</span>
              <span>{getChefLevelInfo(xp).xpForNextLevel} XP</span>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-cream/10 bg-cream/5">
          <div className="flex items-center justify-between text-xs text-cream/70 mb-2">
            <span>Overall Mastery</span>
            <span className="font-bold text-kitchen-sage">{averageMastery}%</span>
          </div>
          <div className="w-full bg-cream/10 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-kitchen-sage h-full rounded-full transition-all duration-500 ease-out" 
              style={{ width: `${averageMastery}%` }}
            />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Floating active timer bar if drill is running/paused and user is NOT on the drills view */}
        {activeDrill && (activeDrill.status === 'running' || activeDrill.status === 'paused') && location.pathname !== '/drills' && (
          <div className="bg-kitchen-terracotta text-cream px-4 py-2 flex items-center justify-between shadow-lg animate-bounce-subtle z-50">
            <div className="flex items-center gap-2 text-sm font-medium truncate">
              <span className="w-2.5 h-2.5 rounded-full bg-cream animate-ping shrink-0" />
              <span className="truncate">Active Drill: <strong>{activeTechniqueName}</strong> ({formatTime(activeDrill.remainingSeconds)})</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeDrill.status === 'running' ? (
                <button 
                  onClick={pauseDrill} 
                  className="p-1 hover:bg-cream/20 rounded transition-colors"
                  title="Pause Drill"
                >
                  <Pause className="w-4 h-4" />
                </button>
              ) : (
                <button 
                  onClick={resumeDrill} 
                  className="p-1 hover:bg-cream/20 rounded transition-colors"
                  title="Resume Drill"
                >
                  <Play className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => navigate('/drills')}
                className="flex items-center gap-0.5 px-2.5 py-1 bg-cream text-kitchen-terracotta text-xs font-bold rounded-lg shadow-sm hover:bg-cream/90 transition-colors"
              >
                <span>Focus</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Global Header */}
        <header className="sticky top-0 bg-cream/80 backdrop-blur-md border-b border-kitchen-brown/5 z-10 px-4 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-kitchen-brown md:hidden flex items-center gap-1.5">
              <ChefHat className="w-5 h-5 text-kitchen-terracotta" />
              <span>Cook Skill Bench</span>
            </h2>
            <span className="hidden md:inline text-sm text-kitchen-brown/50 font-medium">Welcome back, Chef</span>
          </div>

          <div className="flex items-center gap-4">
            {/* Streak Widget */}
            <div 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-kitchen-yellow border border-kitchen-brown/5 rounded-xl shadow-sm cursor-pointer hover:scale-105 transition-transform"
              title="Consecutive days practiced"
              onClick={() => navigate('/progress')}
            >
              <Flame className={`w-4 h-4 text-kitchen-terracotta ${streak > 0 ? 'animate-pulse fill-kitchen-terracotta' : ''}`} />
              <span className="text-xs font-bold text-kitchen-brown">{streak} Day Streak</span>
            </div>

            {/* Quick stats for mobile */}
            <div className="md:hidden flex items-center gap-1 bg-kitchen-sage/20 text-kitchen-sage px-2.5 py-1 rounded-xl text-xs font-bold border border-kitchen-sage/10">
              <span>Avg: {averageMastery}%</span>
            </div>
          </div>
        </header>

        {/* Page Content View */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-kitchen-brown text-cream border-t border-cream/10 z-40 flex items-center justify-around py-2 px-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path !== '/' && location.pathname.startsWith(item.path));
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-colors duration-150 ${
                isActive 
                  ? 'text-kitchen-terracotta' 
                  : 'text-cream/60 hover:text-cream'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
