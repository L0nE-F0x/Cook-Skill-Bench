import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Maximize, Minimize } from 'lucide-react';
import type { MediaCue } from '../types';
import { activeCueAt, cuesFromInstructions } from '../lib/mediaCues';

interface CinematicPlayerProps {
  image: string;
  name: string;
  instructions?: string[];
  cues?: MediaCue[];
  heightClass?: string;
  video?: string;
}

export const CinematicPlayer: React.FC<CinematicPlayerProps> = ({
  image,
  name,
  instructions,
  cues: cuesProp,
  heightClass = 'h-40',
  video,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [durationSec, setDurationSec] = useState(10);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const pausedTimeRef = useRef<number>(0);

  const videoDurationMs = 10000;

  const cues = useMemo(() => {
    if (cuesProp && cuesProp.length > 0) return cuesProp;
    if (instructions && instructions.length > 0) {
      return cuesFromInstructions(instructions, durationSec);
    }
    return [];
  }, [cuesProp, instructions, durationSec]);

  const tSec = (progress / 100) * durationSec;
  const currentCue = activeCueAt(cues, tSec);

  useEffect(() => {
    setVideoError(false);
  }, [video]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.play().catch(() => {});
      else videoRef.current.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    const hasActiveVideo = video && !videoError;
    if (hasActiveVideo) {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      return;
    }

    if (isPlaying) {
      const tick = (timestamp: number) => {
        if (!startTimeRef.current) {
          startTimeRef.current = timestamp - (pausedTimeRef.current * videoDurationMs) / 100;
        }
        const elapsed = timestamp - startTimeRef.current;
        const currentProgress = (elapsed / videoDurationMs) * 100;
        if (currentProgress >= 100) {
          startTimeRef.current = timestamp;
          setProgress(0);
        } else {
          setProgress(currentProgress);
        }
        animationFrameRef.current = requestAnimationFrame(tick);
      };
      animationFrameRef.current = requestAnimationFrame(tick);
    } else {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      pausedTimeRef.current = progress;
      startTimeRef.current = null;
    }

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isPlaying, progress, video, videoError]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration || 10;
      setDurationSec(duration);
      setProgress((current / duration) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current?.duration) {
      setDurationSec(videoRef.current.duration);
    }
  };

  const handleTogglePlay = () => setIsPlaying(!isPlaying);

  const handleRestart = () => {
    setProgress(0);
    pausedTimeRef.current = 0;
    startTimeRef.current = null;
    setIsPlaying(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percentage = ((e.clientX - rect.left) / rect.width) * 100;
    setProgress(percentage);
    pausedTimeRef.current = percentage;
    startTimeRef.current = null;
    if (videoRef.current) {
      const duration = videoRef.current.duration || 10;
      videoRef.current.currentTime = (percentage / 100) * duration;
    }
  };

  const seekToCue = (cue: MediaCue) => {
    const pct = durationSec > 0 ? (cue.t / durationSec) * 100 : 0;
    setProgress(Math.min(100, Math.max(0, pct)));
    pausedTimeRef.current = pct;
    startTimeRef.current = null;
    if (videoRef.current) {
      videoRef.current.currentTime = cue.t;
    }
  };

  const handleToggleFullscreen = () => {
    if (!isFullscreen && containerRef.current) {
      containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const formatTime = (pct: number) => {
    const currentSecs = Math.floor((pct / 100) * durationSec);
    const m = Math.floor(currentSecs / 60);
    const s = currentSecs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const getDurationText = () => {
    const m = Math.floor(durationSec / 60);
    const s = Math.round(durationSec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-xl bg-black border border-kitchen-brown/15 shadow-sm group transition-all duration-300 ${
        isFullscreen ? 'w-screen h-screen rounded-none' : `w-full ${heightClass}`
      }`}
    >
      {video && !videoError ? (
        <video
          ref={videoRef}
          src={video}
          loop
          muted={isMuted}
          playsInline
          autoPlay
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onError={() => setVideoError(true)}
          className="w-full h-full object-cover select-none cursor-pointer"
          onClick={handleTogglePlay}
        />
      ) : (
        <img
          src={image}
          alt={name}
          className={`w-full h-full object-cover transition-transform select-none ${
            isPlaying ? 'animate-ken-burns' : 'animate-ken-burns-paused'
          }`}
          onClick={handleTogglePlay}
        />
      )}

      {/* Step caption overlay */}
      {currentCue && (
        <div className="absolute top-8 left-2 right-2 sm:left-3 sm:right-12 pointer-events-none">
          <div className="bg-black/65 text-cream px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-semibold leading-snug shadow-lg border border-cream/10">
            <span className="text-kitchen-terracotta font-black text-[8px] uppercase tracking-widest block mb-0.5">
              Step cue
            </span>
            {currentCue.label}
          </div>
        </div>
      )}

      <div className="absolute top-2 left-2 bg-black/50 text-cream px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest select-none">
        {video && !videoError ? 'Video Guide' : 'Cinematic Loop'}
      </div>

      {/* Cue markers on timeline */}
      {cues.length > 0 && (
        <div className="absolute inset-x-0 bottom-14 px-2.5 pointer-events-none">
          <div className="relative h-0">
            {cues.map((c, i) => {
              const left = durationSec > 0 ? Math.min(98, (c.t / durationSec) * 100) : 0;
              return (
                <button
                  key={i}
                  type="button"
                  title={c.label}
                  onClick={(e) => {
                    e.stopPropagation();
                    seekToCue(c);
                  }}
                  className="absolute -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-kitchen-yellow border border-black/40 pointer-events-auto cursor-pointer hover:scale-150 transition-transform"
                  style={{ left: `${left}%`, bottom: 0 }}
                />
              );
            })}
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 flex flex-col gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity duration-200">
        <div className="w-full bg-cream/20 h-1.5 rounded-full overflow-hidden relative cursor-pointer" onClick={handleSeek}>
          <div className="bg-kitchen-terracotta h-full rounded-full transition-all duration-75" style={{ width: `${progress}%` }} />
        </div>
        <div className="flex items-center justify-between text-cream">
          <div className="flex items-center gap-3">
            <button onClick={handleTogglePlay} className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer" title={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            </button>
            <button onClick={handleRestart} className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer" title="Restart">
              <RotateCcw className="w-3 h-3" />
            </button>
            <span className="text-[9px] font-bold font-mono tracking-wider select-none text-cream/70">
              {formatTime(progress)} / {getDurationText()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setIsMuted(!isMuted)} className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer" title={isMuted ? 'Unmute' : 'Mute'}>
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button onClick={handleToggleFullscreen} className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer" title="Toggle Fullscreen">
              {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};