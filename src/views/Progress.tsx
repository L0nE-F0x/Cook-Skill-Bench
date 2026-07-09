import React, { useMemo } from 'react';
import { Download, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Settings, Moon, Sun } from 'lucide-react';
import { useSkillStore } from '../store/useSkillStore';
import { MasteryChart } from '../components/MasteryChart';
import { format, subDays, startOfWeek } from 'date-fns';

export const Progress: React.FC = () => {
  const { 
    sessions, 
    techniques, 
    preferences, 
    setPreferences, 
    resetDatabase 
  , exportBackup, importBackup } = useSkillStore();

  // Export session data to CSV
  const handleExportCSV = () => {
    if (sessions.length === 0) {
      alert('No session data available to export.');
      return;
    }

    const headers = ['Session ID', 'Technique ID', 'Technique Name', 'Duration (Min)', 'Rating (1-5)', 'Notes', 'Completed At'];
    
    const rows = sessions.map(s => {
      const techName = techniques.find(t => t.id === s.techniqueId)?.name || 'Unknown Technique';
      // Clean notes to avoid breaks in CSV
      const escapedNotes = s.notes ? `"${s.notes.replace(/"/g, '""').replace(/\n/g, ' ')}"` : '""';
      
      return [
        s.id,
        s.techniqueId,
        techName,
        s.durationMin,
        s.rating,
        escapedNotes,
        format(new Date(s.completedAt), 'yyyy-MM-dd HH:mm:ss')
      ];
    });

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `cook_skill_bench_export_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetData = async () => {
    if (window.confirm('WARNING: This will permanently delete all your logged practice sessions and restore default techniques. Are you absolutely sure?')) {
      await resetDatabase();
      alert('Database reset to original seed data.');
    }
  };

  // Generate 13 weeks of heatmap grid data
  const heatmapData = useMemo(() => {
    const grid = [];
    const today = new Date();
    
    // Find the Sunday of 12 weeks ago (first column)
    const startDate = startOfWeek(subDays(today, 12 * 7));

    // Iterate through 13 columns of weeks
    for (let w = 0; w < 13; w++) {
      const weekCols = [];
      // 7 days in a week (Sun - Sat)
      for (let d = 0; d < 7; d++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + (w * 7) + d);
        const formattedDate = format(currentDate, 'yyyy-MM-dd');
        
        // Count sessions logged on this date
        const count = sessions.filter(s => format(new Date(s.completedAt), 'yyyy-MM-dd') === formattedDate).length;
        
        weekCols.push({
          date: currentDate,
          dateStr: formattedDate,
          count
        });
      }
      grid.push(weekCols);
    }
    return grid;
  }, [sessions]);

  // Color matching based on session count
  const getHeatmapColor = (count: number) => {
    if (count >= 3) return 'bg-kitchen-sage hover:scale-110 shadow-sm'; // Very active
    if (count === 2) return 'bg-kitchen-sage/60 hover:scale-110';
    if (count === 1) return 'bg-kitchen-sage/35 hover:scale-110'; // 1 practice
    return 'bg-kitchen-brown/5 hover:bg-kitchen-brown/10'; // 0 practices
  };

  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-black text-kitchen-brown">Culinary Progress & Analytics</h2>
        <p className="text-xs text-kitchen-brown/60">
          Monitor your skill trends and configure application options.
        </p>
      </div>

      {/* Grid of charts and contribution heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Heatmap Widget (Left column, spanning 2 grid spaces on large screens) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Technique Line Chart */}
          <MasteryChart mode="progress-trend" />

          {/* Activity Heatmap Card */}
          <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm">
            <div className="mb-4">
              <h3 className="text-sm font-extrabold uppercase text-kitchen-brown/40 tracking-wider">
                Practice Consistency Heatmap
              </h3>
              <p className="text-xs text-kitchen-brown/60 mt-0.5">
                Practice frequency mapped over the last 13 weeks
              </p>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-2 custom-scrollbar justify-center">
              {/* Row Header Weekdays */}
              <div className="grid grid-rows-7 gap-1 pr-2 border-r border-kitchen-brown/5 shrink-0 text-right select-none">
                {weekdays.map((day, idx) => (
                  <span key={idx} className="h-5 text-[9px] font-extrabold text-kitchen-brown/30 flex items-center justify-end w-3">
                    {day}
                  </span>
                ))}
              </div>

              {/* Heatmap Contribution Squares */}
              <div className="flex gap-1.5 select-none shrink-0">
                {heatmapData.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1">
                    {week.map((cell, dIdx) => (
                      <div
                        key={dIdx}
                        className={`w-5 h-5 rounded-md cursor-help transition-all duration-150 ${getHeatmapColor(cell.count)}`}
                        title={`${cell.count} ${cell.count === 1 ? 'drill' : 'drills'} completed on ${format(cell.date, 'PP')}`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Heatmap legend */}
            <div className="mt-4 flex items-center justify-end gap-1.5 text-[9px] font-bold text-kitchen-brown/40">
              <span>Less</span>
              <div className="w-3.5 h-3.5 bg-kitchen-brown/5 rounded border border-kitchen-brown/5" />
              <div className="w-3.5 h-3.5 bg-kitchen-sage/35 rounded" />
              <div className="w-3.5 h-3.5 bg-kitchen-sage/60 rounded" />
              <div className="w-3.5 h-3.5 bg-kitchen-sage rounded" />
              <span>More</span>
            </div>
          </div>
        </div>

        {/* Configurations, exports, and admin tools (Right column) */}
        <div className="space-y-6">
          
          {/* General Preferences Panel */}
          <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-kitchen-brown/5 pb-3">
              <Settings className="w-4.5 h-4.5 text-kitchen-terracotta" />
              <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/60 tracking-wider">
                Preferences
              </h3>
            </div>

            {/* Sound Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-kitchen-brown block">Timer Completion Alarm</span>
                <span className="text-[10px] text-kitchen-brown/50">Plays double chime when drill timer finishes</span>
              </div>
              <button
                onClick={() => setPreferences({ soundEnabled: !preferences.soundEnabled })}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  preferences.soundEnabled
                    ? 'bg-kitchen-sage/10 border-kitchen-sage/20 text-kitchen-sage'
                    : 'bg-kitchen-brown/5 border-kitchen-brown/10 text-kitchen-brown/40'
                }`}
              >
                {preferences.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
            </div>

            {/* Dark Theme Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-kitchen-brown block">Dark Kitchen Theme</span>
                <span className="text-[10px] text-kitchen-brown/50">Warm dark chrome for low-light cooking</span>
              </div>
              <button
                onClick={() =>
                  setPreferences({
                    theme: preferences.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  preferences.theme === 'dark'
                    ? 'bg-kitchen-terracotta/15 border-kitchen-terracotta/30 text-kitchen-terracotta'
                    : 'bg-kitchen-brown/5 border-kitchen-brown/10 text-kitchen-brown/40'
                }`}
                aria-label="Toggle dark theme"
              >
                {preferences.theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Export Data Panel */}
          <div className="bg-cream/50 border border-kitchen-brown/10 p-5 rounded-2xl shadow-sm space-y-3">
            <h3 className="text-xs font-extrabold uppercase text-kitchen-brown/40 tracking-wider">
              Data Management
            </h3>
            <p className="text-[10px] text-kitchen-brown/50">
              Download your full history of practice sessions, ratings, durations, and notes formatted in a comma-separated CSV.
            </p>

            <button
              onClick={handleExportCSV}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-kitchen-brown text-cream hover:bg-kitchen-terracotta rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export History CSV</span>
            </button>

            <button
              onClick={async () => {
                const backup = await exportBackup();
                const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `cook-skill-bench-backup-${new Date().toISOString().slice(0,10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-kitchen-sage text-cream hover:bg-kitchen-sage/95 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Full Backup (JSON)</span>
            </button>

            <label className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-kitchen-brown/15 bg-cream hover:bg-kitchen-brown/5 rounded-xl text-xs font-bold transition-all cursor-pointer">
              <span>Import Backup (JSON)</span>
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const data = JSON.parse(text);
                    if (!window.confirm('Import will replace local techniques, sessions, recipes, and schedules. Continue?')) return;
                    await importBackup(data);
                    alert('Backup imported successfully.');
                  } catch (err) {
                    console.error(err);
                    alert('Import failed. Check the file format.');
                  }
                  e.target.value = '';
                }}
              />
            </label>

          </div>

          {/* Dangerous/Admin Panel */}
          <div className="bg-cream/50 border border-red-200/50 p-5 rounded-2xl shadow-sm space-y-3">
            <h3 className="text-xs font-extrabold uppercase text-red-500/70 tracking-wider">
              Danger Zone
            </h3>
            <p className="text-[10px] text-kitchen-brown/50">
              Permanently purge all customized techniques and delete the full history of logged sessions. Wipes local IndexedDB database and restores default 12 techniques.
            </p>

            <button
              onClick={handleResetData}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset Database to Seed Defaults</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
