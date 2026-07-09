import React, { useEffect, useRef } from 'react';
import { Play, Pause, X, Check } from 'lucide-react';
import { useSkillStore } from '../store/useSkillStore';

export const Timer: React.FC = () => {
  const { 
    activeDrill, 
    preferences, 
    pauseDrill, 
    resumeDrill, 
    cancelDrill,
    finishActiveDrill
  } = useSkillStore();

  const prevStatusRef = useRef<string | null>(null);

  // Sound synthesis using Web Audio API
  const playTimerAlarm = () => {
    if (!preferences.soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const playBeep = (delay: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(987.77, ctx.currentTime + delay); // B5 note
        
        gain.gain.setValueAtTime(0, ctx.currentTime + delay);
        gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.25);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.3);
      };

      // Play three sharp double-beeps
      playBeep(0);
      playBeep(0.15);
      playBeep(0.5);
      playBeep(0.65);
      playBeep(1.0);
      playBeep(1.15);
    } catch (e) {
      console.warn('Web Audio alarm synthesis blocked or failed:', e);
    }
  };

  // Play alarm when transitioning to completed
  useEffect(() => {
    if (activeDrill && activeDrill.status === 'completed' && prevStatusRef.current === 'running') {
      playTimerAlarm();
    }
    if (activeDrill) {
      prevStatusRef.current = activeDrill.status;
    } else {
      prevStatusRef.current = null;
    }
  }, [activeDrill]);

  if (!activeDrill) return null;

  const { remainingSeconds, totalSeconds, status } = activeDrill;

  // Formatting remaining time as MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // SVG parameters for circular indicator
  const radius = 120;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const progress = activeDrill.mode === 'timed'
    ? (totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0)
    : Math.min(1.0, remainingSeconds / 1800); // relative to 30 mins (1800s)
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-cream text-kitchen-brown">
      {/* Circle Timer Graphic */}
      <div className="relative w-72 h-72 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 260 260">
          {/* Background circle track */}
          <circle
            cx="130"
            cy="130"
            r={radius}
            className="stroke-kitchen-brown/5 fill-none"
            strokeWidth={strokeWidth}
          />
          {/* Active progress track */}
          <circle
            cx="130"
            cy="130"
            r={radius}
            className={`fill-none transition-all duration-1000 ease-linear ${
              status === 'completed' 
                ? 'stroke-kitchen-sage' 
                : status === 'paused' 
                  ? 'stroke-kitchen-yellow' 
                  : 'stroke-kitchen-terracotta'
            }`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>

        {/* Digital numbers container */}
        <div className="absolute flex flex-col items-center">
          <span className={`text-5xl font-extrabold tracking-wider font-mono select-none transition-all ${
            status === 'completed' 
              ? 'text-kitchen-sage scale-105' 
              : status === 'paused' 
                ? 'text-kitchen-brown/60' 
                : 'text-kitchen-brown animate-pulse-subtle'
          }`}>
            {formatTime(remainingSeconds)}
          </span>
          <span className="text-xs uppercase tracking-widest font-bold text-kitchen-brown/40 mt-1 select-none">
            {activeDrill.mode === 'timed' ? status : `Stopwatch (${status})`}
          </span>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
        {status === 'running' && (
          <button
            onClick={pauseDrill}
            className="flex items-center gap-2 px-6 py-3 bg-kitchen-brown text-cream hover:bg-kitchen-brown/90 font-bold rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Pause className="w-5 h-5" />
            <span>Pause Tracker</span>
          </button>
        )}

        {status === 'paused' && (
          <button
            onClick={resumeDrill}
            className="flex items-center gap-2 px-6 py-3 bg-kitchen-terracotta text-cream hover:bg-kitchen-terracotta/90 font-bold rounded-xl shadow-md transition-all active:scale-95 animate-pulse cursor-pointer"
          >
            <Play className="w-5 h-5" />
            <span>Resume Tracker</span>
          </button>
        )}

        {activeDrill.mode === 'untimed' && status === 'running' && (
          <button
            onClick={finishActiveDrill}
            className="flex items-center gap-2 px-6 py-3 bg-kitchen-sage text-cream hover:bg-kitchen-sage/95 font-bold rounded-xl shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Check className="w-5 h-5" />
            <span>Finish Cooking</span>
          </button>
        )}

        {(status === 'running' || status === 'paused') && (
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to discard this practice session?')) {
                cancelDrill();
              }
            }}
            className="flex items-center justify-center p-3 text-red-500 hover:bg-red-50 border border-red-200 rounded-xl transition-colors cursor-pointer"
            title="Discard Drill"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {status === 'completed' && (
          <div className="flex items-center gap-2 text-kitchen-sage font-extrabold text-sm border border-kitchen-sage/20 bg-kitchen-sage/10 px-4 py-2 rounded-xl">
            <Check className="w-5 h-5 shrink-0 animate-bounce" />
            <span>Session finished! Rate and save below.</span>
          </div>
        )}
      </div>
    </div>
  );
};
