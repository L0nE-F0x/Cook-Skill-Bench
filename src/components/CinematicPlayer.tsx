import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Maximize, Minimize } from 'lucide-react';

interface CinematicPlayerProps {
  image: string;
  name: string;
  instructions?: string[];
  heightClass?: string;
  video?: string;
}

export const CinematicPlayer: React.FC<CinematicPlayerProps> = ({ 
  image, 
  name,
  heightClass = 'h-40',
  video
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const pausedTimeRef = useRef<number>(0);

  const videoDuration = 10000; // 10 seconds loop duration for fallback image

  // Reset video error state if the URL changes
  useEffect(() => {
    setVideoError(false);
  }, [video]);

  // Sync mute state on HTML5 video tag
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Sync play/pause states on HTML5 video tag
  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.play().catch(() => {});
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying]);

  // Ken burns image fallback progress timer (active only when not showing video)
  useEffect(() => {
    const hasActiveVideo = video && !videoError;
    if (hasActiveVideo) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    if (isPlaying) {
      const tick = (timestamp: number) => {
        if (!startTimeRef.current) {
          startTimeRef.current = timestamp - (pausedTimeRef.current * videoDuration) / 100;
        }

        const elapsed = timestamp - startTimeRef.current;
        const currentProgress = (elapsed / videoDuration) * 100;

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
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      pausedTimeRef.current = progress;
      startTimeRef.current = null;
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, progress, video, videoError]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      const duration = videoRef.current.duration || 10;
      setProgress((current / duration) * 100);
    }
  };

  // Handle manual play/pause toggle
  const handleTogglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  // Reset/Restart animation or video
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

  // Scrub timeline to click location
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const percentage = (clickX / width) * 100;
    
    setProgress(percentage);
    pausedTimeRef.current = percentage;
    startTimeRef.current = null;

    if (videoRef.current) {
      const duration = videoRef.current.duration || 10;
      videoRef.current.currentTime = (percentage / 100) * duration;
    }
  };

  // Toggle simulated fullscreen
  const handleToggleFullscreen = () => {
    if (!isFullscreen && containerRef.current) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const formatTime = (pct: number) => {
    const duration = videoRef.current?.duration || (videoDuration / 1000);
    const currentSecs = Math.floor((pct / 100) * duration);
    return `0:${currentSecs.toString().padStart(2, '0')}`;
  };

  const getDurationText = () => {
    const duration = videoRef.current?.duration || (videoDuration / 1000);
    return `0:${Math.round(duration).toString().padStart(2, '0')}`;
  };

  return (
    <div 
      ref={containerRef}
      className={`relative overflow-hidden rounded-xl bg-black border border-kitchen-brown/15 shadow-sm group transition-all duration-300 ${
        isFullscreen ? 'w-screen h-screen rounded-none' : `w-full ${heightClass}`
      }`}
    >
      {/* Media Layer (Video or Image Fallback) */}
      {video && !videoError ? (
        <video
          ref={videoRef}
          src={video}
          loop
          muted={isMuted}
          playsInline
          autoPlay
          onTimeUpdate={handleTimeUpdate}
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



      {/* Video Overlay Info */}
      <div className="absolute top-2 left-2 bg-black/50 text-cream px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest select-none">
        {video && !videoError ? 'Video Guide' : 'Cinematic Loop'}
      </div>

      {/* Glassmorphic Media Controls Dashboard */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 flex flex-col gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity duration-200">
        
        {/* Clickable Seekbar timeline track */}
        <div className="w-full bg-cream/20 h-1.5 rounded-full overflow-hidden relative cursor-pointer" onClick={handleSeek}>
          <div 
            className="bg-kitchen-terracotta h-full rounded-full transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Buttons Panel */}
        <div className="flex items-center justify-between text-cream">
          {/* Left panel: Play, loop, timer */}
          <div className="flex items-center gap-3">
            <button 
              onClick={handleTogglePlay}
              className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            </button>
            
            <button 
              onClick={handleRestart}
              className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer"
              title="Restart"
            >
              <RotateCcw className="w-3 h-3" />
            </button>

            <span className="text-[9px] font-bold font-mono tracking-wider select-none text-cream/70">
              {formatTime(progress)} / {getDurationText()}
            </span>
          </div>

          {/* Right panel: Volume toggle, Fullscreen toggle */}
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsMuted(!isMuted)}
              className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button 
              onClick={handleToggleFullscreen}
              className="p-1 hover:bg-cream/15 rounded-lg transition-colors cursor-pointer"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
