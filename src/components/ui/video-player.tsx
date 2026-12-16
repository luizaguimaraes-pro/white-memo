'use client';

import {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
  type MouseEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  LuPlay as Play,
  LuPause as Pause,
  LuVolume2 as Volume2,
  LuVolume1 as Volume1,
  LuVolumeX as VolumeX,
  LuMaximize as Maximize,
  LuMinimize as Minimize,
  LuRotateCcw as RotateCcw,
  LuRotateCw as RotateCw,
  LuSlidersVertical as Sliders,
  LuPictureInPicture2 as PictureInPicture2,
  LuCheck as Check,
  LuLoaderCircle as Loader2,
  LuCircleAlert as AlertCircle,
  LuRefreshCw as RefreshCw,
} from 'react-icons/lu';

export interface VideoPlayerProps {
  /** Fonte do vídeo (URL ou blob URL) */
  src: string;
  /** Imagem de capa / pôster antes do play */
  poster?: string;
  /** Tipo MIME do vídeo (ex: 'video/mp4') */
  mimeType?: string;
  /** Título do vídeo para exibição na barra superior */
  title?: string;
  /** Iniciar automaticamente */
  autoPlay?: boolean;
  /** Repetir vídeo em loop */
  loop?: boolean;
  /** Iniciar mutado */
  muted?: boolean;
  /** Classes CSS adicionais para o container */
  className?: string;
  /** Callback disparado ao término do vídeo */
  onEnded?: () => void;
  /** Callback disparado ao iniciar reprodução */
  onPlay?: () => void;
  /** Callback disparado ao pausar reprodução */
  onPause?: () => void;
}

const PLAYBACK_RATES = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0] as const;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const totalSecs = Math.floor(seconds);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const mStr = String(mins).padStart(2, '0');
  const sStr = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mStr}:${sStr}`;
  }
  return `${mStr}:${sStr}`;
}

const emptyPiPSubscribe = () => () => {};

export function VideoPlayer({
  src,
  poster,
  mimeType: _mimeType,
  title,
  autoPlay = false,
  loop = false,
  muted = false,
  className = '',
  onEnded,
  onPlay,
  onPause,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressTrackRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hudTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastClickTimeRef = useRef<number>(0);
  const lastSeekTimeRef = useRef<number>(0);

  // Estados de Reprodução
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(muted ? 0 : 1);
  const [prevVolume, setPrevVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(muted);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estados de Interação
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPositionPercent, setHoverPositionPercent] = useState<number | null>(null);
  const [isSpeedMenuOpen, setIsSpeedMenuOpen] = useState(false);
  const [isVolumeHovered, setIsVolumeHovered] = useState(false);
  const supportsPiP = useSyncExternalStore(
    emptyPiPSubscribe,
    () => typeof document !== 'undefined' && 'pictureInPictureEnabled' in document && Boolean(document.pictureInPictureEnabled),
    () => false
  );

  // HUD & Feedback Central
  const [hudMessage, setHudMessage] = useState<string | null>(null);
  const [centerFeedback, setCenterFeedback] = useState<'play' | 'pause' | 'backward' | 'forward' | null>(null);

  // Reseta estado e recarrega vídeo caso o `src` mude (ex: troca de item ou galeria)
  const [prevSrc, setPrevSrc] = useState(src);
  if (src !== prevSrc) {
    setPrevSrc(src);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);
    setError(null);
    setIsBuffering(false);
    setHasStarted(false);
  }

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      try {
        video.load();
      } catch {
        // Ignora em ambientes de teste sem implementação de load()
      }
      if (autoPlay) {
        video.play()?.catch?.(() => {
          // Autoplay sem interação pode ser restrito pelo browser
        });
      }
    }
  }, [src, autoPlay]);

  // Mostra HUD temporário
  const showHud = useCallback((message: string) => {
    setHudMessage(message);
    if (hudTimeoutRef.current) clearTimeout(hudTimeoutRef.current);
    hudTimeoutRef.current = setTimeout(() => {
      setHudMessage(null);
    }, 1500);
  }, []);

  // Feedback central transitório
  const triggerCenterFeedback = useCallback((type: 'play' | 'pause' | 'backward' | 'forward') => {
    setCenterFeedback(type);
    setTimeout(() => {
      setCenterFeedback((prev) => (prev === type ? null : prev));
    }, 600);
  }, []);

  // Sincroniza estado de fullscreen
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = Boolean(document.fullscreenElement);
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Auto-hide de controles inteligente (mantém visível ao pausar, scrubbar ou abrir menu)
  const resetControlsTimeout = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);

    if (isPlaying && !isScrubbing && !isSpeedMenuOpen) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }
  }, [isPlaying, isScrubbing, isSpeedMenuOpen]);

  // Atualiza timeout ao alterar estados críticos
  useEffect(() => {
    if (!isPlaying || isScrubbing || isSpeedMenuOpen) {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      const timer = setTimeout(() => setShowControls(true), 0);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => resetControlsTimeout(), 0);
      return () => clearTimeout(timer);
    }
  }, [isPlaying, isScrubbing, isSpeedMenuOpen, resetControlsTimeout]);

  // Ações de Play / Pause
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          ?.then?.(() => {
            setIsPlaying(true);
            setHasStarted(true);
            setError(null);
          })
          ?.catch?.(() => {
            // Reprodução automática bloqueada pelo navegador sem interação
          });
      }
      triggerCenterFeedback('play');
    } else {
      video.pause();
      setIsPlaying(false);
      triggerCenterFeedback('pause');
    }
  }, [triggerCenterFeedback]);

  // Salto de tempo (+ / - segundos)
  const seekRelative = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    const newTime = Math.min(Math.max(0, video.currentTime + delta), video.duration || 0);
    video.currentTime = newTime;
    setCurrentTime(newTime);
    if (delta > 0) {
      triggerCenterFeedback('forward');
      showHud(`+${delta}s`);
    } else {
      triggerCenterFeedback('backward');
      showHud(`${delta}s`);
    }
  }, [showHud, triggerCenterFeedback]);

  // Salto para porcentagem do vídeo (0% a 90%)
  const seekToPercent = useCallback((percent: number) => {
    const video = videoRef.current;
    if (!video) return;
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
    if (dur > 0) {
      const targetTime = (percent / 100) * dur;
      video.currentTime = targetTime;
      setCurrentTime(targetTime);
    }
    showHud(`${percent}%`);
  }, [duration, showHud]);

  // Volume e Mute
  const handleVolumeChange = useCallback((newVolume: number) => {
    const video = videoRef.current;
    if (!video) return;

    const clamped = Math.min(Math.max(0, newVolume), 1);
    video.volume = clamped;
    setVolume(clamped);

    if (clamped === 0) {
      video.muted = true;
      setIsMuted(true);
    } else {
      video.muted = false;
      setIsMuted(false);
      setPrevVolume(clamped);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted || volume === 0) {
      const restored = prevVolume > 0 ? prevVolume : 1;
      video.muted = false;
      video.volume = restored;
      setIsMuted(false);
      setVolume(restored);
      showHud(`Volume ${Math.round(restored * 100)}%`);
    } else {
      setPrevVolume(volume);
      video.muted = true;
      video.volume = 0;
      setIsMuted(true);
      setVolume(0);
      showHud('Mudo');
    }
  }, [isMuted, volume, prevVolume, showHud]);

  // Velocidade de reprodução
  const changePlaybackRate = useCallback((rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
    setIsSpeedMenuOpen(false);
    showHud(`${rate}x`);
  }, [showHud]);

  // Tela cheia
  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        if (container.requestFullscreen) {
          await container.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch {
      // Ignora restrições de permissão do navegador
    }
  }, []);

  // Picture-in-Picture
  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !supportsPiP) return;

    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignora restrições do navegador
    }
  }, [supportsPiP]);

  // Cálculo de posição no Scrubber
  const calculateScrubPosition = useCallback((clientX: number) => {
    const track = progressTrackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const pos = (clientX - rect.left) / rect.width;
    return Math.min(Math.max(0, pos), 1);
  }, []);

  // Hover na barra de progresso
  const handleProgressMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const ratio = calculateScrubPosition(e.clientX);
    setHoverPositionPercent(ratio * 100);
    setHoverTime(ratio * duration);
  };

  const handleProgressMouseLeave = () => {
    setHoverPositionPercent(null);
    setHoverTime(null);
  };

  // Iniciar Scrubbing com throttling para não sobrecarregar requisições Range
  const handleProgressPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const track = progressTrackRef.current;
    const video = videoRef.current;
    if (!track || !video) return;

    track.setPointerCapture(e.pointerId);
    setIsScrubbing(true);

    const ratio = calculateScrubPosition(e.clientX);
    const targetTime = ratio * (video.duration || 0);
    video.currentTime = targetTime;
    setCurrentTime(targetTime);

    const handlePointerMove = (moveEvent: globalThis.PointerEvent) => {
      const moveRatio = calculateScrubPosition(moveEvent.clientX);
      const moveTargetTime = moveRatio * (video.duration || 0);
      setCurrentTime(moveTargetTime);
      setHoverPositionPercent(moveRatio * 100);
      setHoverTime(moveTargetTime);

      // Throttling de 80ms para evitar tempestade de requisições de range no backend
      const now = Date.now();
      if (now - lastSeekTimeRef.current > 80) {
        lastSeekTimeRef.current = now;
        if ('fastSeek' in video && typeof (video as { fastSeek?: (t: number) => void }).fastSeek === 'function') {
          (video as { fastSeek: (t: number) => void }).fastSeek(moveTargetTime);
        } else {
          video.currentTime = moveTargetTime;
        }
      }
    };

    const handlePointerUp = (upEvent: globalThis.PointerEvent) => {
      try {
        track.releasePointerCapture(upEvent.pointerId);
      } catch {
        // Ignora caso o ponteiro já tenha sido liberado
      }
      setIsScrubbing(false);
      const finalRatio = calculateScrubPosition(upEvent.clientX);
      const finalTargetTime = finalRatio * (video.duration || 0);
      video.currentTime = finalTargetTime;
      setCurrentTime(finalTargetTime);

      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // Eventos de clique no vídeo (simples = play/pause, duplo = saltar 10s ou fullscreen)
  const handleVideoAreaClick = (e: MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    const diff = now - lastClickTimeRef.current;
    lastClickTimeRef.current = now;

    if (diff < 280) {
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);

      const rect = e.currentTarget.getBoundingClientRect();
      const xRatio = (e.clientX - rect.left) / rect.width;

      if (xRatio < 0.3) {
        seekRelative(-10);
      } else if (xRatio > 0.7) {
        seekRelative(10);
      } else {
        toggleFullscreen();
      }
    } else {
      clickTimeoutRef.current = setTimeout(() => {
        togglePlay();
      }, 280);
    }
  };

  // Atalhos de Teclado
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
      return;
    }

    // Teclas numéricas 0-9: saltar para porcentagem do vídeo
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      seekToPercent(parseInt(e.key, 10) * 10);
      return;
    }

    switch (e.key) {
      case ' ':
      case 'k':
      case 'K':
        e.preventDefault();
        togglePlay();
        break;
      case 'ArrowLeft':
      case 'j':
      case 'J':
        e.preventDefault();
        seekRelative(e.shiftKey ? -10 : -5);
        break;
      case 'ArrowRight':
      case 'l':
      case 'L':
        e.preventDefault();
        seekRelative(e.shiftKey ? 10 : 5);
        break;
      case 'ArrowUp':
        e.preventDefault();
        handleVolumeChange(volume + 0.1);
        showHud(`Volume ${Math.round(Math.min(volume + 0.1, 1) * 100)}%`);
        break;
      case 'ArrowDown':
        e.preventDefault();
        handleVolumeChange(volume - 0.1);
        showHud(`Volume ${Math.round(Math.max(volume - 0.1, 0) * 100)}%`);
        break;
      case 'm':
      case 'M':
        e.preventDefault();
        toggleMute();
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        toggleFullscreen();
        break;
      case 'Escape':
        if (isFullscreen) {
          e.preventDefault();
          toggleFullscreen();
        }
        break;
    }
  };

  // Atualização do buffer
  const updateBuffer = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.duration) return;

    if (video.buffered.length > 0) {
      for (let i = 0; i < video.buffered.length; i++) {
        if (video.buffered.start(i) <= video.currentTime && video.currentTime <= video.buffered.end(i)) {
          setBufferedPercent((video.buffered.end(i) / video.duration) * 100);
          return;
        }
      }
    }
  }, []);

  // Porcentagem atual tocada
  const playedPercent = useMemo(() => {
    if (!duration || duration === 0) return 0;
    return Math.min(Math.max(0, (currentTime / duration) * 100), 100);
  }, [currentTime, duration]);

  // Ícone de volume dinâmico
  const VolumeIcon = useMemo(() => {
    if (isMuted || volume === 0) return VolumeX;
    if (volume < 0.5) return Volume1;
    return Volume2;
  }, [isMuted, volume]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label={title ? `Reprodutor de vídeo: ${title}` : 'Reprodutor de vídeo'}
      onKeyDown={handleKeyDown}
      onMouseMove={resetControlsTimeout}
      onMouseEnter={resetControlsTimeout}
      onMouseLeave={() => {
        if (isPlaying && !isScrubbing && !isSpeedMenuOpen) {
          setShowControls(false);
        }
      }}
      className={`group relative flex items-center justify-center overflow-hidden bg-black select-none outline-none font-sans ${
        isFullscreen ? 'fixed inset-0 z-[9999] h-screen w-screen' : 'rounded-card aspect-video w-full'
      } ${!showControls && isPlaying ? 'cursor-none' : 'cursor-default'} ${className}`}
    >
      {/* Elemento de Vídeo Nativo */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        loop={loop}
        muted={muted}
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.duration && Number.isFinite(v.duration)) {
            setDuration(v.duration);
          }
          updateBuffer();
        }}
        onPlay={() => {
          setIsPlaying(true);
          setHasStarted(true);
          setError(null);
          onPlay?.();
        }}
        onPause={() => {
          setIsPlaying(false);
          onPause?.();
        }}
        onTimeUpdate={() => {
          if (!isScrubbing && videoRef.current) {
            setCurrentTime(videoRef.current.currentTime);
          }
          updateBuffer();
        }}
        onDurationChange={() => {
          if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
            setDuration(videoRef.current.duration);
          }
        }}
        onProgress={updateBuffer}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={() => {
          setIsPlaying(false);
          setShowControls(true);
          onEnded?.();
        }}
        onError={() => {
          const v = videoRef.current;
          // Ignora aborto normal de requisições de seek/troca de rota
          if (v?.error?.code === 1) {
            return;
          }
          setIsBuffering(false);
          setError('Não foi possível carregar ou reproduzir este vídeo.');
        }}
        className="h-full w-full object-contain pointer-events-none"
      />

      {/* Camada de Toque / Clique no Vídeo */}
      <div
        className="absolute inset-0 z-10 cursor-pointer"
        onClick={handleVideoAreaClick}
        aria-hidden="true"
      />

      {/* Notificação HUD de Atalhos com Borda e Brilho Dinâmicos */}
      {hudMessage && (
        <div
          className="pointer-events-none absolute top-6 right-6 z-30 flex items-center gap-2 rounded-pill px-4 py-1.5 text-xs font-semibold text-white shadow-2xl backdrop-blur-md transition-all animate-in fade-in zoom-in-95 duration-150"
          style={{
            background: 'rgba(10, 10, 10, 0.88)',
            border: '1px solid color-mix(in srgb, var(--t-action-primary-bg) 40%, rgba(255,255,255,0.15))',
            boxShadow: '0 8px 24px rgba(0,0,0,0.6), 0 0 16px color-mix(in srgb, var(--t-action-primary-bg) 30%, transparent)',
          }}
        >
          <span>{hudMessage}</span>
        </div>
      )}

      {/* Ícone de Feedback Central Animado (Play / Pause / Saltos) */}
      {centerFeedback && (
        <div
          className="pointer-events-none absolute z-30 flex size-20 items-center justify-center rounded-full text-white shadow-2xl backdrop-blur-md transition-all animate-out fade-out zoom-out-125 duration-500"
          style={{
            background: 'rgba(10, 10, 10, 0.65)',
            border: '2px solid color-mix(in srgb, var(--t-action-primary-bg) 50%, rgba(255,255,255,0.3))',
            boxShadow: '0 12px 32px rgba(0,0,0,0.6), 0 0 24px color-mix(in srgb, var(--t-action-primary-bg) 35%, transparent)',
          }}
        >
          {centerFeedback === 'play' && <Play size={36} className="fill-white translate-x-0.5" />}
          {centerFeedback === 'pause' && <Pause size={36} className="fill-white" />}
          {centerFeedback === 'forward' && (
            <div className="flex flex-col items-center">
              <RotateCw size={28} />
              <span className="text-[10px] font-bold mt-0.5">+10s</span>
            </div>
          )}
          {centerFeedback === 'backward' && (
            <div className="flex flex-col items-center">
              <RotateCcw size={28} />
              <span className="text-[10px] font-bold mt-0.5">-10s</span>
            </div>
          )}
        </div>
      )}

      {/* Botão Central Hero com Cores Dinâmicas da Marca */}
      {!isPlaying && !hasStarted && !isBuffering && !error && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          aria-label="Reproduzir vídeo"
          className="group/hero absolute z-20 flex size-20 items-center justify-center rounded-full text-white shadow-2xl backdrop-blur-md transition-all duration-300 hover:scale-110 active:scale-95"
          style={{
            background: 'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.22), rgba(15,15,15,0.7))',
            border: '2px solid rgba(255,255,255,0.35)',
            boxShadow: '0 12px 36px rgba(0,0,0,0.6), 0 0 30px color-mix(in srgb, var(--t-action-primary-bg) 40%, transparent)',
          }}
        >
          <div
            className="absolute inset-0 rounded-full opacity-0 group-hover/hero:opacity-100 transition-opacity duration-300 -z-10"
            style={{
              background: 'radial-gradient(circle, color-mix(in srgb, var(--t-action-primary-bg) 80%, transparent), transparent 70%)',
              filter: 'blur(8px)',
            }}
          />
          <Play size={34} className="fill-white translate-x-0.5 drop-shadow-md transition-transform group-hover/hero:scale-110" />
        </button>
      )}

      {/* Spinner de Buffering com Cor Dinâmica */}
      {isBuffering && !error && (
        <div className="pointer-events-none absolute z-20 flex flex-col items-center justify-center gap-2 rounded-xl bg-black/60 p-4 text-white backdrop-blur-sm border border-white/10">
          <Loader2
            size={38}
            className="animate-spin"
            style={{
              color: 'var(--t-action-primary-bg)',
              filter: 'drop-shadow(0 0 10px var(--t-action-primary-bg))',
            }}
          />
          <span className="text-xs font-medium opacity-90">Carregando...</span>
        </div>
      )}

      {/* Estado de Erro com Ação de Recarregamento */}
      {error && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/90 p-6 text-center text-white">
          <AlertCircle size={40} className="text-danger" />
          <p className="text-sm font-medium text-white/90 max-w-sm">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              const video = videoRef.current;
              if (video) {
                try {
                  video.load();
                } catch {
                  // Fallback
                }
                video.play()?.catch?.(() => {});
              }
            }}
            className="mt-2 inline-flex items-center gap-2 rounded-pill px-4 py-2 text-xs font-semibold text-white shadow-md transition-all hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, var(--t-action-primary-bg), var(--t-accent-500, var(--t-action-primary-bg)))',
              boxShadow: '0 0 16px color-mix(in srgb, var(--t-action-primary-bg) 40%, transparent)',
            }}
          >
            <RefreshCw size={14} />
            <span>Tentar novamente</span>
          </button>
        </div>
      )}

      {/* Mini Barra de Progresso no Rodapé (Quando os controles estiverem ocultos) */}
      <div
        className={`pointer-events-none absolute bottom-0 inset-x-0 h-1 transition-opacity duration-300 z-15 ${
          showControls || !isPlaying ? 'opacity-0' : 'opacity-90'
        }`}
        style={{
          background: 'rgba(255,255,255,0.15)',
        }}
      >
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${playedPercent}%`,
            background: 'linear-gradient(90deg, var(--t-action-primary-bg) 0%, var(--t-accent-500, var(--t-action-primary-bg)) 100%)',
            boxShadow: '0 0 8px var(--t-action-primary-bg)',
          }}
        />
      </div>

      {/* Barra de Título Superior (se fornecido) */}
      {title && (
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 via-black/30 to-transparent transition-opacity duration-300 ${
            showControls ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="truncate text-sm font-medium text-white/95 drop-shadow-md">
            {title}
          </span>
        </div>
      )}

      {/* OVERLAY DE CONTROLES INFERIOR */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end bg-gradient-to-t from-black/95 via-black/60 to-transparent px-3 pb-3 pt-10 transition-all duration-300 group-hover:opacity-100 group-hover:pointer-events-auto ${
          showControls || !isPlaying
            ? 'opacity-100 pointer-events-auto translate-y-0'
            : 'opacity-0 pointer-events-none translate-y-1'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* BARRA DE PROGRESSO / SCRUBBER DINÂMICA */}
        <div
          ref={progressTrackRef}
          role="slider"
          aria-label="Progresso do vídeo"
          aria-valuemin={0}
          aria-valuemax={duration || 100}
          aria-valuenow={currentTime}
          aria-valuetext={`${formatTime(currentTime)} de ${formatTime(duration)}`}
          tabIndex={0}
          onPointerDown={handleProgressPointerDown}
          onMouseMove={handleProgressMouseMove}
          onMouseLeave={handleProgressMouseLeave}
          className="group/track relative flex h-6 w-full cursor-pointer touch-none items-center py-1"
        >
          {/* Linha de fundo */}
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/20 backdrop-blur-xs transition-all duration-150 group-hover/track:h-2.5">
            {/* Barra de buffer carregado */}
            <div
              className="absolute top-0 bottom-0 left-0 bg-white/35 transition-all duration-200"
              style={{ width: `${bufferedPercent}%` }}
            />

            {/* Barra fantasma de prévia no hover com cor de apoio */}
            {hoverPositionPercent !== null && (
              <div
                className="absolute top-0 bottom-0 left-0 transition-opacity"
                style={{
                  width: `${hoverPositionPercent}%`,
                  background: 'color-mix(in srgb, var(--t-action-primary-bg) 40%, rgba(255,255,255,0.25))',
                }}
              />
            )}

            {/* Barra tocada com gradiente dinâmico da marca */}
            <div
              className="absolute top-0 bottom-0 left-0 transition-all duration-75"
              style={{
                width: `${playedPercent}%`,
                background: 'linear-gradient(90deg, var(--t-action-primary-bg) 0%, var(--t-accent-500, var(--t-action-primary-bg)) 100%)',
                boxShadow: '0 0 10px color-mix(in srgb, var(--t-action-primary-bg) 60%, transparent)',
              }}
            />
          </div>

          {/* Marcador / Thumb arrastável com anel e brilho dinâmico */}
          <div
            className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md transition-transform duration-150 group-hover/track:scale-135 ${
              isScrubbing ? 'scale-150 ring-4' : ''
            }`}
            style={{
              left: `${playedPercent}%`,
              backgroundColor: 'var(--t-action-primary-bg)',
              boxShadow: '0 0 12px var(--t-action-primary-bg), 0 2px 6px rgba(0,0,0,0.6)',
            }}
          />

          {/* Tooltip flutuante de tempo com design elegante */}
          {hoverPositionPercent !== null && hoverTime !== null && (
            <div
              className="pointer-events-none absolute -top-8 -translate-x-1/2 rounded-md px-2 py-0.5 text-[11px] font-mono font-semibold text-white shadow-xl backdrop-blur-md border border-white/20"
              style={{
                left: `${hoverPositionPercent}%`,
                background: 'linear-gradient(180deg, rgba(20,20,20,0.95), rgba(10,10,10,0.95))',
                boxShadow: '0 4px 12px rgba(0,0,0,0.5), 0 0 8px color-mix(in srgb, var(--t-action-primary-bg) 30%, transparent)',
              }}
            >
              {formatTime(hoverTime)}
            </div>
          )}
        </div>

        {/* BOTÕES DE CONTROLE */}
        <div className="flex items-center justify-between gap-1 sm:gap-2 pt-1.5 text-white min-w-0">
          {/* LADO ESQUERDO: Play, Saltos, Volume, Tempo */}
          <div className="flex items-center gap-0.5 sm:gap-2 min-w-0">
            {/* Play / Pause */}
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pausar (espaço)' : 'Reproduzir (espaço)'}
              className="flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-pill text-white/95 transition-all hover:bg-white/20 hover:text-white active:scale-95"
            >
              {isPlaying ? (
                <Pause size={19} className="fill-white" />
              ) : (
                <Play size={19} className="fill-white translate-x-0.5" />
              )}
            </button>

            {/* Retroceder 10s */}
            <button
              type="button"
              onClick={() => seekRelative(-10)}
              aria-label="Retroceder 10 segundos"
              title="Retroceder 10s"
              className="hidden min-[420px]:flex size-8 shrink-0 items-center justify-center rounded-pill text-white/80 transition-all hover:bg-white/15 hover:text-white active:scale-95"
            >
              <RotateCcw size={16} />
            </button>

            {/* Avançar 10s */}
            <button
              type="button"
              onClick={() => seekRelative(10)}
              aria-label="Avançar 10 segundos"
              title="Avançar 10s"
              className="hidden min-[420px]:flex size-8 shrink-0 items-center justify-center rounded-pill text-white/80 transition-all hover:bg-white/15 hover:text-white active:scale-95"
            >
              <RotateCw size={16} />
            </button>

            {/* Volume + Slider Expansível */}
            <div
              className="relative flex items-center"
              onMouseEnter={() => setIsVolumeHovered(true)}
              onMouseLeave={() => setIsVolumeHovered(false)}
            >
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Desmutar (m)' : 'Mutar (m)'}
                className="flex size-8 items-center justify-center rounded-pill text-white/80 transition-all hover:bg-white/15 hover:text-white"
              >
                <VolumeIcon size={18} />
              </button>

              <div
                className={`overflow-hidden transition-all duration-200 flex items-center ${
                  isVolumeHovered ? 'w-20 opacity-100 pl-1 pr-2' : 'w-0 opacity-0'
                }`}
              >
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  aria-label="Controle de volume"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/30 focus:outline-none"
                  style={{
                    accentColor: 'var(--t-action-primary-bg)',
                  }}
                />
              </div>
            </div>

            {/* Contador de Tempo */}
            <div className="ml-1 text-xs font-mono font-medium text-white/90 tabular-nums">
              <span>{formatTime(currentTime)}</span>
              <span className="mx-1.5 text-white/40">/</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* LADO DIREITO: Velocidade, PiP, Tela Cheia */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            {/* Menu de Velocidade Dinâmico */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsSpeedMenuOpen((prev) => !prev)}
                aria-label="Velocidade de reprodução"
                title="Velocidade"
                className="flex h-8 items-center gap-1.5 rounded-pill px-2.5 text-xs font-semibold transition-all duration-200 shadow-xs active:scale-95"
                style={
                  isSpeedMenuOpen || playbackRate !== 1.0
                    ? {
                        background: 'linear-gradient(135deg, var(--t-action-primary-bg), var(--t-accent-500, var(--t-action-primary-bg)))',
                        color: 'var(--t-text-on-action, #ffffff)',
                        boxShadow: '0 0 14px color-mix(in srgb, var(--t-action-primary-bg) 45%, transparent)',
                      }
                    : {
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        color: 'rgba(255,255,255,0.85)',
                      }
                }
              >
                <Sliders size={13} />
                <span>{playbackRate}x</span>
              </button>

              {isSpeedMenuOpen && (
                <div
                  className="absolute bottom-11 right-0 z-40 w-36 rounded-xl border border-white/20 bg-neutral-950/95 p-1.5 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 duration-150"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/50 border-b border-white/10 mb-1">
                    Velocidade
                  </div>
                  {PLAYBACK_RATES.map((rate) => {
                    const isSelected = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => changePlaybackRate(rate)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'color-mix(in srgb, var(--t-action-primary-bg) 25%, transparent)',
                                color: 'white',
                                fontWeight: 600,
                              }
                            : {
                                color: 'rgba(255,255,255,0.8)',
                              }
                        }
                      >
                        <span>{rate === 1.0 ? '1.0x (Normal)' : `${rate}x`}</span>
                        {isSelected && (
                          <Check
                            size={14}
                            style={{ color: 'var(--t-action-primary-bg)' }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Picture-in-Picture */}
            {supportsPiP && (
              <button
                type="button"
                onClick={togglePiP}
                aria-label="Picture-in-Picture"
                title="Picture-in-Picture"
                className="hidden sm:flex size-8 items-center justify-center rounded-pill text-white/80 transition-all hover:bg-white/15 hover:text-white active:scale-95"
              >
                <PictureInPicture2 size={16} />
              </button>
            )}

            {/* Tela Cheia */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Sair da tela cheia (f)' : 'Tela cheia (f)'}
              title={isFullscreen ? 'Sair da tela cheia (f)' : 'Tela cheia (f)'}
              className="flex size-8 items-center justify-center rounded-pill text-white/80 transition-all hover:bg-white/15 hover:text-white active:scale-95"
            >
              {isFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
