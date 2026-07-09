import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid
} from 'recharts';
import { format, subDays } from 'date-fns';
import { useSkillStore } from '../store/useSkillStore';

interface MasteryChartProps {
  mode: 'dashboard' | 'progress-trend';
}

export const MasteryChart: React.FC<MasteryChartProps> = ({ mode }) => {
  const { sessions, techniques } = useSkillStore();
  const [selectedTechId, setSelectedTechId] = useState<string>(techniques[0]?.id || '');

  // 1. Dashboard: Sessions over last 30 days
  const getDashboardData = () => {
    const data = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const date = subDays(now, i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const label = format(date, 'MMM dd');
      const count = sessions.filter(s => format(new Date(s.completedAt), 'yyyy-MM-dd') === dateStr).length;
      
      data.push({
        date: label,
        'Drills Logged': count,
      });
    }
    return data;
  };

  // 2. Progress Trend: historical mastery for a single technique
  const getTechniqueTrendData = (techId: string) => {
    const techSessions = sessions
      .filter(s => s.techniqueId === techId)
      .sort((a, b) => a.completedAt - b.completedAt); // Chronological order

    if (techSessions.length === 0) return [];

    return techSessions.map((session, index) => {
      const windowStart = Math.max(0, index - 4);
      const recentSessions = techSessions.slice(windowStart, index + 1);
      const sum = recentSessions.reduce((acc, s) => acc + s.rating, 0);
      const avg = sum / recentSessions.length;
      const mastery = Math.round(avg * 20);

      return {
        sessionNum: `Drill ${index + 1}`,
        date: format(new Date(session.completedAt), 'MMM dd'),
        Mastery: mastery,
        Rating: session.rating,
      };
    });
  };

  if (mode === 'dashboard') {
    const data = getDashboardData();
    const totalDrills = sessions.filter(s => {
      const thirtyDaysAgo = subDays(new Date(), 30).getTime();
      return s.completedAt >= thirtyDaysAgo;
    }).length;

    return (
      <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm">
        <div className="mb-4">
          <h3 className="text-sm font-extrabold uppercase text-kitchen-brown/40 tracking-wider">
            Practice Frequency
          </h3>
          <p className="text-2xl font-black text-kitchen-brown">
            {totalDrills} <span className="text-xs font-medium text-kitchen-brown/60">drills in last 30 days</span>
          </p>
        </div>

        <div className="h-64 w-full">
          {totalDrills === 0 ? (
            <div className="h-full flex items-center justify-center border-2 border-dashed border-kitchen-brown/10 rounded-xl text-xs text-kitchen-brown/40 italic">
              No sessions logged in the last 30 days. Start a drill to see progress!
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E07A5F" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#E07A5F" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2C2522" strokeOpacity={0.05} />
                <XAxis 
                  dataKey="date" 
                  stroke="#2C2522" 
                  strokeOpacity={0.4} 
                  fontSize={10} 
                  tickLine={false} 
                />
                <YAxis 
                  stroke="#2C2522" 
                  strokeOpacity={0.4} 
                  fontSize={10} 
                  allowDecimals={false} 
                  tickLine={false} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#F8F1E9', 
                    borderColor: 'rgba(44, 37, 34, 0.1)', 
                    borderRadius: '12px',
                    fontSize: '11px',
                    color: '#2C2522'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="Drills Logged" 
                  stroke="#E07A5F" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorCount)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    );
  }

  // mode === 'progress-trend'
  const trendData = selectedTechId ? getTechniqueTrendData(selectedTechId) : [];
  const selectedTech = techniques.find(t => t.id === selectedTechId);

  return (
    <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-extrabold uppercase text-kitchen-brown/40 tracking-wider">
            Technique Mastery Trend
          </h3>
          <p className="text-xs text-kitchen-brown/60">
            Moving average of the last 5 session scores
          </p>
        </div>

        <select
          value={selectedTechId}
          onChange={(e) => setSelectedTechId(e.target.value)}
          className="px-3 py-1.5 text-xs font-bold rounded-xl border border-kitchen-brown/15 bg-cream hover:bg-kitchen-brown/5 text-kitchen-brown shadow-sm focus:outline-none transition-colors"
        >
          {techniques.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className="h-64 w-full">
        {trendData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-kitchen-brown/10 rounded-xl p-4 text-center">
            <span className="text-xs text-kitchen-brown/40 italic">
              No practice logs for "{selectedTech?.name || 'this technique'}".
            </span>
            <span className="text-[10px] text-kitchen-brown/50 mt-1">
              Log at least one drill to begin generating trend data.
            </span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMastery" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#81B29A" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#81B29A" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2C2522" strokeOpacity={0.05} />
              <XAxis 
                dataKey="sessionNum" 
                stroke="#2C2522" 
                strokeOpacity={0.4} 
                fontSize={10} 
                tickLine={false} 
              />
              <YAxis 
                stroke="#2C2522" 
                strokeOpacity={0.4} 
                fontSize={10} 
                domain={[0, 100]}
                tickLine={false} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#F8F1E9', 
                  borderColor: 'rgba(44, 37, 34, 0.1)', 
                  borderRadius: '12px',
                  fontSize: '11px',
                  color: '#2C2522'
                }} 
              />
              <Area 
                type="monotone" 
                dataKey="Mastery" 
                stroke="#81B29A" 
                strokeWidth={2.5}
                fillOpacity={1} 
                fill="url(#colorMastery)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
