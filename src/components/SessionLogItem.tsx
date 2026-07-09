import React, { useState } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { Star, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import type { PracticeSession } from '../types';
import { useSkillStore } from '../store/useSkillStore';

interface SessionLogItemProps {
  session: PracticeSession;
}

export const SessionLogItem: React.FC<SessionLogItemProps> = ({ session }) => {
  const [isOpen, setIsOpen] = useState(false);
  const techniques = useSkillStore((state) => state.techniques);

  const technique = techniques.find((t) => t.id === session.techniqueId);
  const techniqueName = technique ? technique.name : 'Unknown Technique';
  const techniqueCategory = technique ? technique.category : 'General';

  const stars = Array.from({ length: 5 }, (_, i) => i + 1);

  return (
    <div className="bg-cream/40 border border-kitchen-brown/10 rounded-2xl overflow-hidden transition-all shadow-sm">
      {/* Header View */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-kitchen-brown/5 transition-colors select-none"
      >
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs uppercase font-extrabold tracking-wider text-kitchen-brown/40">
                {techniqueCategory}
              </span>
              <span className="text-[10px] text-kitchen-brown/50">•</span>
              <span className="text-xs text-kitchen-brown/50" title={format(new Date(session.completedAt), 'PPpp')}>
                {formatDistanceToNow(new Date(session.completedAt), { addSuffix: true })}
              </span>
            </div>
            <h4 className="text-sm font-bold text-kitchen-brown truncate mt-0.5">
              {techniqueName}
            </h4>
          </div>
        </div>

        {/* Rating and Duration info */}
        <div className="flex items-center justify-between sm:justify-end gap-4">
          <div className="flex items-center gap-1">
            {stars.map((star) => (
              <Star 
                key={star} 
                className={`w-3.5 h-3.5 ${
                  star <= session.rating 
                    ? 'text-kitchen-terracotta fill-kitchen-terracotta' 
                    : 'text-kitchen-brown/20'
                }`} 
              />
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-kitchen-brown/60">
            <span className="flex items-center gap-1 font-semibold">
              <Clock className="w-3.5 h-3.5 text-kitchen-brown/40" />
              {session.durationMin}m
            </span>
            {isOpen ? (
              <ChevronUp className="w-4 h-4 text-kitchen-brown/40" />
            ) : (
              <ChevronDown className="w-4 h-4 text-kitchen-brown/40" />
            )}
          </div>
        </div>
      </div>

      {/* Expandable Notes Panel */}
      {isOpen && (
        <div className="px-4 pb-4 pt-2 border-t border-kitchen-brown/5 bg-cream/10 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="font-extrabold text-[10px] uppercase text-kitchen-brown/40 tracking-wider block mb-1">
                Practice Notes
              </span>
              <p className="text-kitchen-brown/80 leading-relaxed whitespace-pre-wrap">
                {session.notes.trim() || 'No specific notes recorded for this practice session.'}
              </p>
            </div>
            <div className="space-y-2 border-t sm:border-t-0 sm:border-l border-kitchen-brown/5 pt-3 sm:pt-0 sm:pl-4">
              <div>
                <span className="font-extrabold text-[10px] uppercase text-kitchen-brown/40 tracking-wider block">
                  Session Log Details
                </span>
                <div className="mt-1 space-y-1 text-kitchen-brown/70">
                  <div className="flex justify-between">
                    <span>Started:</span>
                    <span className="font-medium">{format(new Date(session.startedAt), 'p')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Completed:</span>
                    <span className="font-medium">{format(new Date(session.completedAt), 'p')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Date:</span>
                    <span className="font-medium">{format(new Date(session.completedAt), 'PP')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
