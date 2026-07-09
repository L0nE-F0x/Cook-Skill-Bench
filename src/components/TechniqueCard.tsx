import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, CheckCircle2, Film } from 'lucide-react';
import type { Technique } from '../types';
import { useSkillStore } from '../store/useSkillStore';

interface TechniqueCardProps {
  technique: Technique;
  onWatchVideo?: (technique: Technique) => void;
}

export const TechniqueCard: React.FC<TechniqueCardProps> = ({ technique, onWatchVideo }) => {
  const navigate = useNavigate();
  const startDrill = useSkillStore((state) => state.startDrill);
  const allTechniques = useSkillStore((state) => state.techniques);

  // Find prerequisite names
  const prereqNames = technique.prerequisites
    .map(id => allTechniques.find(t => t.id === id)?.name)
    .filter(Boolean) as string[];

  // Quick start a 15-minute drill
  const handleQuickStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    startDrill(technique.id, 15);
    navigate('/drills');
  };

  const handleWatchVideo = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onWatchVideo) {
      onWatchVideo(technique);
    }
  };

  // Get color based on mastery level
  const getMasteryColor = (score: number) => {
    if (score >= 80) return 'bg-kitchen-sage'; // Mastery
    if (score >= 50) return 'bg-kitchen-terracotta'; // Intermediate
    if (score > 0) return 'bg-kitchen-yellow text-kitchen-brown'; // Beginner
    return 'bg-kitchen-brown/20'; // Unpracticed
  };

  const getMasteryBg = (score: number) => {
    if (score >= 80) return 'bg-kitchen-sage/10 border-kitchen-sage/20 text-kitchen-sage';
    if (score >= 50) return 'bg-kitchen-terracotta/10 border-kitchen-terracotta/20 text-kitchen-terracotta';
    if (score > 0) return 'bg-kitchen-yellow/30 border-kitchen-yellow/50 text-kitchen-brown/80';
    return 'bg-kitchen-brown/5 border-kitchen-brown/10 text-kitchen-brown/50';
  };

  return (
    <div className="flex flex-col bg-cream/50 border border-kitchen-brown/10 rounded-2xl p-5 shadow-sm hover:shadow-md hover:scale-[1.01] hover:border-kitchen-terracotta/20 transition-all duration-200">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
            <span className="inline-block text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/40">
              {technique.category}
            </span>
            {technique.cuisine && (
              <span className="inline-block text-[9px] font-black text-kitchen-terracotta bg-kitchen-terracotta/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                {technique.cuisine}
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-kitchen-brown leading-tight">
            {technique.name}
          </h3>
        </div>
        <div className={`text-xs font-bold px-2 py-1 rounded-lg border ${getMasteryBg(technique.mastery)}`}>
          {technique.mastery === 0 ? 'Not Practiced' : `${technique.mastery}% Mastery`}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-kitchen-brown/5 h-2 rounded-full overflow-hidden mb-4">
        <div 
          className={`h-full rounded-full transition-all duration-500 ease-out ${getMasteryColor(technique.mastery)}`} 
          style={{ width: `${technique.mastery}%` }}
        />
      </div>

      {/* Prerequisites section */}
      <div className="flex-1 mb-4">
        {prereqNames.length > 0 ? (
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-kitchen-brown/40 uppercase tracking-widest block">
              Prerequisites
            </span>
            <div className="flex flex-wrap gap-1 mt-1">
              {prereqNames.map((name, i) => (
                <span 
                  key={i} 
                  className="inline-flex items-center gap-0.5 text-[10px] font-medium bg-kitchen-brown/5 text-kitchen-brown/70 px-2 py-0.5 rounded-md"
                >
                  <CheckCircle2 className="w-2.5 h-2.5 text-kitchen-brown/40" />
                  {name}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <span className="text-[10px] text-kitchen-brown/40 italic">
            No prerequisites required
          </span>
        )}
      </div>

      {/* Bottom Button Actions */}
      <div className="flex items-center gap-2 mt-auto">
        <button
          onClick={handleWatchVideo}
          className="flex items-center justify-center p-2.5 border border-kitchen-brown/15 bg-cream/35 text-kitchen-brown hover:bg-kitchen-brown hover:text-cream rounded-xl transition-all cursor-pointer shadow-sm hover:shadow"
          title="Watch Video Guide"
        >
          <Film className="w-4 h-4" />
        </button>

        <button
          onClick={handleQuickStart}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-kitchen-brown text-cream hover:bg-kitchen-terracotta rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer hover:shadow"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Quick Drill (15m)</span>
        </button>
      </div>
    </div>
  );
};
