import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpen, 
  Clock, 
  Star, 
  Filter, 
  X,
  Play
} from 'lucide-react';
import { useSkillStore } from '../store/useSkillStore';
import { SessionLogItem } from '../components/SessionLogItem';
import { subDays, startOfDay, endOfDay, isWithinInterval } from 'date-fns';

export const Logbook: React.FC = () => {
  const navigate = useNavigate();
  const { sessions, techniques, isLoading } = useSkillStore();

  // Filters State
  const [selectedTechId, setSelectedTechId] = useState('All');
  const [selectedRating, setSelectedRating] = useState('All'); // 'All', '5', '4+', '3+'
  const [dateFilter, setDateFilter] = useState('All'); // 'All', 'Today', 'Week', 'Month', 'Custom'
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Clear all filters
  const resetFilters = () => {
    setSelectedTechId('All');
    setSelectedRating('All');
    setDateFilter('All');
    setCustomStartDate('');
    setCustomEndDate('');
  };

  // Filtered Sessions List
  const filteredSessions = useMemo(() => {
    return sessions
      .filter((s) => {
        // 1. Technique filter
        if (selectedTechId !== 'All' && s.techniqueId !== selectedTechId) {
          return false;
        }

        // 2. Rating filter
        if (selectedRating !== 'All') {
          if (selectedRating === '5' && s.rating !== 5) return false;
          if (selectedRating === '4+' && s.rating < 4) return false;
          if (selectedRating === '3+' && s.rating < 3) return false;
        }

        // 3. Date range filter
        if (dateFilter !== 'All') {
          const sDate = new Date(s.completedAt);
          const today = new Date();
          
          if (dateFilter === 'Today') {
            const start = startOfDay(today);
            const end = endOfDay(today);
            return isWithinInterval(sDate, { start, end });
          }
          
          if (dateFilter === 'Week') {
            const start = startOfDay(subDays(today, 7));
            const end = endOfDay(today);
            return isWithinInterval(sDate, { start, end });
          }
          
          if (dateFilter === 'Month') {
            const start = startOfDay(subDays(today, 30));
            const end = endOfDay(today);
            return isWithinInterval(sDate, { start, end });
          }

          if (dateFilter === 'Custom' && (customStartDate || customEndDate)) {
            const start = customStartDate ? startOfDay(new Date(customStartDate)) : new Date(0);
            const end = customEndDate ? endOfDay(new Date(customEndDate)) : new Date();
            return isWithinInterval(sDate, { start, end });
          }
        }

        return true;
      })
      .sort((a, b) => b.completedAt - a.completedAt); // Newest first
  }, [sessions, selectedTechId, selectedRating, dateFilter, customStartDate, customEndDate]);

  // Statistics calculation for filtered set
  const logStats = useMemo(() => {
    const count = filteredSessions.length;
    if (count === 0) return { count: 0, totalTime: 0, avgRating: 0 };

    const totalTime = filteredSessions.reduce((acc, s) => acc + s.durationMin, 0);
    const avgRating = Math.round((filteredSessions.reduce((acc, s) => acc + s.rating, 0) / count) * 10) / 10;

    return { count, totalTime, avgRating };
  }, [filteredSessions]);

  // Formats minutes into HR/MIN
  const formatTimePlayed = (totalMin: number) => {
    if (totalMin < 60) return `${totalMin}m`;
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  };

  const isFilterActive = selectedTechId !== 'All' || selectedRating !== 'All' || dateFilter !== 'All';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-kitchen-terracotta"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-black text-kitchen-brown">Practice Logbook</h2>
        <p className="text-xs text-kitchen-brown/60">
          Chronological breakdown of deliberate culinary exercises.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-cream/50 border border-kitchen-brown/10 p-4 rounded-2xl shadow-sm text-center">
          <span className="text-[9px] font-bold uppercase text-kitchen-brown/40 tracking-wider block">
            Total Practices
          </span>
          <span className="text-xl font-black text-kitchen-brown mt-0.5 inline-block">
            {logStats.count}
          </span>
        </div>
        <div className="bg-cream/50 border border-kitchen-brown/10 p-4 rounded-2xl shadow-sm text-center">
          <span className="text-[9px] font-bold uppercase text-kitchen-brown/40 tracking-wider block">
            Time Logged
          </span>
          <span className="text-xl font-black text-kitchen-brown mt-0.5 inline-block flex items-center justify-center gap-1">
            <Clock className="w-4 h-4 text-kitchen-brown/40 shrink-0" />
            {formatTimePlayed(logStats.totalTime)}
          </span>
        </div>
        <div className="bg-cream/50 border border-kitchen-brown/10 p-4 rounded-2xl shadow-sm text-center">
          <span className="text-[9px] font-bold uppercase text-kitchen-brown/40 tracking-wider block">
            Average Rating
          </span>
          <span className="text-xl font-black text-kitchen-brown mt-0.5 inline-block flex items-center justify-center gap-1">
            <Star className="w-4 h-4 text-kitchen-terracotta fill-kitchen-terracotta shrink-0" />
            {logStats.avgRating > 0 ? `${logStats.avgRating}/5` : '0'}
          </span>
        </div>
      </div>

      {/* Filters Form Container */}
      <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm space-y-4">
        <div className="flex items-center gap-1.5 border-b border-kitchen-brown/5 pb-2.5">
          <Filter className="w-4 h-4 text-kitchen-terracotta" />
          <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/60 tracking-wider">
            Filter Practice History
          </h3>
          {isFilterActive && (
            <button 
              onClick={resetFilters}
              className="ml-auto text-[10px] font-bold text-kitchen-terracotta hover:underline flex items-center gap-0.5"
            >
              <X className="w-3 h-3" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Filter by Technique */}
          <div className="space-y-1.5">
            <label className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
              Technique
            </label>
            <select
              value={selectedTechId}
              onChange={(e) => setSelectedTechId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-kitchen-brown/15 bg-cream hover:bg-kitchen-brown/5 text-kitchen-brown focus:outline-none transition-colors"
            >
              <option value="All">All Techniques</option>
              {techniques.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Rating */}
          <div className="space-y-1.5">
            <label className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
              Rating
            </label>
            <select
              value={selectedRating}
              onChange={(e) => setSelectedRating(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-kitchen-brown/15 bg-cream hover:bg-kitchen-brown/5 text-kitchen-brown focus:outline-none transition-colors"
            >
              <option value="All">All Ratings</option>
              <option value="5">5 Stars only</option>
              <option value="4+">4+ Stars</option>
              <option value="3+">3+ Stars</option>
            </select>
          </div>

          {/* Filter by Date Period */}
          <div className="space-y-1.5">
            <label className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
              Date Period
            </label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-kitchen-brown/15 bg-cream hover:bg-kitchen-brown/5 text-kitchen-brown focus:outline-none transition-colors"
            >
              <option value="All">All Time</option>
              <option value="Today">Today</option>
              <option value="Week">Last 7 Days</option>
              <option value="Month">Last 30 Days</option>
              <option value="Custom">Custom Range</option>
            </select>
          </div>
        </div>

        {/* Custom Date Range Panel */}
        {dateFilter === 'Custom' && (
          <div className="grid grid-cols-2 gap-4 border-t border-kitchen-brown/5 pt-3 animate-slide-in">
            <div className="space-y-1.5">
              <label className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
                Start Date
              </label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-kitchen-brown/15 bg-cream text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/50 block">
                End Date
              </label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-kitchen-brown/15 bg-cream text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40"
              />
            </div>
          </div>
        )}
      </div>

      {/* Chronological Logs List */}
      <div className="space-y-2.5">
        {filteredSessions.length === 0 ? (
          <div className="bg-cream/40 border-2 border-dashed border-kitchen-brown/10 p-12 rounded-2xl text-center">
            <BookOpen className="w-10 h-10 text-kitchen-brown/20 mx-auto mb-3" />
            <p className="text-xs text-kitchen-brown/60 font-bold">No sessions found</p>
            {isFilterActive ? (
              <p className="text-[10px] text-kitchen-brown/40 mt-1">
                No logs match your current filter settings. Try clearing filters.
              </p>
            ) : (
              <div className="space-y-3 mt-2">
                <p className="text-[10px] text-kitchen-brown/40">
                  Your kitchen logbook is empty. Schedule and log a timed drill to record technique comments!
                </p>
                <button
                  onClick={() => navigate('/drills')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-kitchen-brown hover:bg-kitchen-terracotta text-cream text-[10px] font-bold rounded-xl shadow-sm transition-all"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start First Drill</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          filteredSessions.map((session) => (
            <SessionLogItem key={session.id} session={session} />
          ))
        )}
      </div>
    </div>
  );
};
