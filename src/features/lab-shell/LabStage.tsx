import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getExperimentSourceUrl } from '../../config/site';
import { Button } from '../../design-system/Button';
import {
  AspectFrame,
  BlackHoleCameraPreset,
  BlackHoleParams,
  BlackHoleTelemetry,
  Language,
  QualityMode,
  getAdjacentLiveExperiments,
} from '../../domain/experiments';
import {
  BlackHoleCanvas,
  BlackHoleCanvasHandle,
} from '../../experiments/blackHole/BlackHoleCanvas';
import {
  AUTO_TOUR_DURATION_SEC,
  BLACK_HOLE_TOUR_ACTS,
  DEFAULT_BLACK_HOLE_PARAMS,
} from '../../experiments/blackHole/tourScript';
import { CreatorBar } from '../creator-studio/CreatorBar';
import { copyTextToClipboard } from '../../utils/clipboard';
import { ControlDrawer } from './ControlDrawer';

interface Props {
  lang: Language;
  cinemaMode: boolean;
  creatorMode: boolean;
  onBackToGallery: () => void;
  onSelectExperiment: (experimentId: string) => void;
  onToggleCinema: (next: boolean) => void;
  onLoadLocalHtml: (name: string, content: string) => void;
  onExitCreatorMode: () => void;
}

/** Tour choreography clock: ~15 Hz instead of one React render per animation frame. */
const TOUR_TICK_MS = 66;
const TOUR_TICK_SEC = TOUR_TICK_MS / 1000;
/** Smoothing factor per tour tick (66 ms) — matches the old 0.08 @ 60 fps feel. */
const TOUR_LERP = 0.24;

function parseInitialParams(): BlackHoleParams {
  if (typeof window === 'undefined') return DEFAULT_BLACK_HOLE_PARAMS;
  const sp = new URLSearchParams(window.location.search);
  const num = (key: string, fallback: number, min: number, max: number) => {
    const raw = sp.get(key);
    if (!raw) return fallback;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
  };
  return {
    gravity: num('g', DEFAULT_BLACK_HOLE_PARAMS.gravity, 0.4, 2.6),
    spin: num('s', DEFAULT_BLACK_HOLE_PARAMS.spin, 0.1, 1.8),
    diskDensity: num('d', DEFAULT_BLACK_HOLE_PARAMS.diskDensity, 0.4, 1.8),
    lensing: num('l', DEFAULT_BLACK_HOLE_PARAMS.lensing, 0.3, 2.2),
    timeScale: num('t', DEFAULT_BLACK_HOLE_PARAMS.timeScale, 0.15, 2.4),
    zoom: num('z', DEFAULT_BLACK_HOLE_PARAMS.zoom, 0.65, 2.1),
    showTrails: sp.get('tr') ? sp.get('tr') === '1' : DEFAULT_BLACK_HOLE_PARAMS.showTrails,
    showJets: sp.get('jt') ? sp.get('jt') === '1' : DEFAULT_BLACK_HOLE_PARAMS.showJets,
    showGrid: sp.get('gr') ? sp.get('gr') === '1' : DEFAULT_BLACK_HOLE_PARAMS.showGrid,
  };
}

export const LabStage: React.FC<Props> = ({
  lang,
  cinemaMode,
  creatorMode,
  onBackToGallery,
  onSelectExperiment,
  onToggleCinema,
  onLoadLocalHtml,
  onExitCreatorMode,
}) => {
  const isAr = lang === 'ar';
  const adjacent = useMemo(() => getAdjacentLiveExperiments('001-black-hole'), []);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasHandleRef = useRef<BlackHoleCanvasHandle | null>(null);
  const [params, setParams] = useState<BlackHoleParams>(() => parseInitialParams());
  const [qualityMode, setQualityMode] = useState<QualityMode>('auto');
  const [aspectFrame, setAspectFrame] = useState<AspectFrame>('full');
  const [isPaused, setIsPaused] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Auto-Explore choreographed tour state
  const [tourActive, setTourActive] = useState(false);
  const [tourElapsed, setTourElapsed] = useState(0);
  const [takeoverNotice, setTakeoverNotice] = useState(false);
  const triggeredActsRef = useRef<Set<number>>(new Set());

  // Creator capture states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [copiedPreset, setCopiedPreset] = useState(false);
  const [snapshotFlash, setSnapshotFlash] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [telemetry, setTelemetry] = useState<BlackHoleTelemetry>({
    fps: 60,
    activeParticles: 14,
    consumedCount: 0,
    schwarzschildKm: 33.96,
    peakVelocityC: 0.62,
    resolvedQuality: 'desktop',
    pointerCoords: null,
  });

  const currentAct = useMemo(
    () =>
      BLACK_HOLE_TOUR_ACTS.find(
        (act) => tourElapsed >= act.startSec && tourElapsed < act.endSec
      ) ?? BLACK_HOLE_TOUR_ACTS[BLACK_HOLE_TOUR_ACTS.length - 1],
    [tourElapsed]
  );

  useEffect(() => {
    if (!creatorMode) {
      setAspectFrame('full');
      if (cinemaMode) onToggleCinema(false);
    }
  }, [creatorMode, cinemaMode, onToggleCinema]);

  useEffect(() => {
    if (!tourActive || isPaused) return;
    const id = window.setInterval(() => {
      setTourElapsed((prev) => Math.min(AUTO_TOUR_DURATION_SEC, prev + TOUR_TICK_SEC));
    }, TOUR_TICK_MS);
    return () => window.clearInterval(id);
  }, [tourActive, isPaused]);

  // Stop the choreography once the final act has been reached.
  useEffect(() => {
    if (tourActive && tourElapsed >= AUTO_TOUR_DURATION_SEC) {
      setTourActive(false);
    }
  }, [tourActive, tourElapsed]);

  useEffect(() => {
    if (!tourActive) return;

    if (currentAct.triggerEvent && !triggeredActsRef.current.has(currentAct.id)) {
      triggeredActsRef.current.add(currentAct.id);
      if (currentAct.triggerEvent === 'burst') canvasHandleRef.current?.launchBurst();
      if (currentAct.triggerEvent === 'binary') canvasHandleRef.current?.spawnBinary();
      if (currentAct.triggerEvent === 'jet') canvasHandleRef.current?.triggerJetPulse();
    }

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const tgt = currentAct.targetParams;

    // Choreograph smooth 3D camera flight for the active tour act
    canvasHandleRef.current?.setCameraAngles(
      currentAct.cameraYaw,
      currentAct.cameraPitch
    );

    setParams((prev) => ({
      gravity: tgt.gravity !== undefined ? lerp(prev.gravity, tgt.gravity, TOUR_LERP) : prev.gravity,
      spin: tgt.spin !== undefined ? lerp(prev.spin, tgt.spin, TOUR_LERP) : prev.spin,
      diskDensity:
        tgt.diskDensity !== undefined
          ? lerp(prev.diskDensity, tgt.diskDensity, TOUR_LERP)
          : prev.diskDensity,
      lensing: tgt.lensing !== undefined ? lerp(prev.lensing, tgt.lensing, TOUR_LERP) : prev.lensing,
      timeScale:
        tgt.timeScale !== undefined ? lerp(prev.timeScale, tgt.timeScale, TOUR_LERP) : prev.timeScale,
      zoom: tgt.zoom !== undefined ? lerp(prev.zoom, tgt.zoom, TOUR_LERP) : prev.zoom,
      showTrails: tgt.showTrails ?? prev.showTrails,
      showJets: tgt.showJets ?? prev.showJets,
      showGrid: tgt.showGrid ?? prev.showGrid,
    }));
  }, [tourActive, tourElapsed, currentAct]);

  const handleManualTakeover = useCallback(() => {
    setHasInteracted(true);
    if (tourActive) {
      setTourActive(false);
      setTakeoverNotice(true);
      setTimeout(() => setTakeoverNotice(false), 2600);
    }
  }, [tourActive]);

  const startOrToggleTour = useCallback(() => {
    setHasInteracted(true);
    if (tourActive) {
      setTourActive(false);
      return;
    }
    triggeredActsRef.current.clear();
    setTakeoverNotice(false);
    setIsPaused(false);
    setTourElapsed(0);
    setTourActive(true);
  }, [tourActive]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in embedded preview iframes
    }
  }, []);

  const handleReset = useCallback(() => {
    setTourActive(false);
    setTourElapsed(0);
    setIsPaused(false);
    setParams(DEFAULT_BLACK_HOLE_PARAMS);
    canvasHandleRef.current?.resetSimulation();
    try {
      const studioSuffix =
        new URLSearchParams(window.location.search).get('studio') === '1'
          ? '?studio=1'
          : '';
      window.history.replaceState({}, '', `/lab/001-black-hole${studioSuffix}`);
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  const handleToggleAudio = useCallback(() => {
    const next = !audioEnabled;
    const actual = canvasHandleRef.current?.toggleAudio(next) ?? false;
    setAudioEnabled(actual);
  }, [audioEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      ) {
        return;
      }
      if (creatorMode && (e.key === 'h' || e.key === 'H')) {
        onToggleCinema(!cinemaMode);
      } else if (e.key === ' ') {
        // Let Space activate a focused control instead of hijacking it for pause.
        const target = e.target;
        if (
          target instanceof HTMLButtonElement ||
          target instanceof HTMLAnchorElement ||
          target instanceof HTMLSelectElement
        ) {
          return;
        }
        e.preventDefault();
        setIsPaused((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        handleReset();
      } else if (e.key === 'b' || e.key === 'B') {
        handleManualTakeover();
        setIsPaused(false);
        canvasHandleRef.current?.launchBurst();
      } else if (e.key === 'c' || e.key === 'C') {
        if (!cinemaMode) setControlsOpen((o) => !o);
      } else if (e.key === 'f' || e.key === 'F') {
        void handleToggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleAudio();
      } else if (e.key === 'Escape') {
        if (cinemaMode) onToggleCinema(false);
        else if (controlsOpen) setControlsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    creatorMode,
    cinemaMode,
    controlsOpen,
    onToggleCinema,
    handleReset,
    handleManualTakeover,
    handleToggleFullscreen,
    handleToggleAudio,
  ]);

  useEffect(() => {
    if (!isRecording) {
      setRecordingSec(0);
      return;
    }
    const id = window.setInterval(() => setRecordingSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  // Stop any active MediaRecorder cleanly if user navigates away
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore recorder stop errors during teardown
        }
      }
    };
  }, []);

  const updateParam = <K extends keyof BlackHoleParams>(
    key: K,
    value: BlackHoleParams[K]
  ) => {
    handleManualTakeover();
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleScreenshot = () => {
    const dataUrl = canvasHandleRef.current?.captureScreenshot();
    if (!dataUrl) return;
    setSnapshotFlash(true);
    setTimeout(() => setSnapshotFlash(false), 240);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `black-hole-${Date.now()}.png`;
    a.click();
  };

  const handleToggleRecordVideo = () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    const canvas = canvasHandleRef.current?.getCanvas();
    if (!canvas || typeof MediaRecorder === 'undefined') return;
    try {
      const stream = canvas.captureStream(60);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 6_000_000,
      });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `black-hole-clip-${Date.now()}.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
    }
  };

  const handleSharePreset = async () => {
    const sp = new URLSearchParams({
      g: params.gravity.toFixed(2),
      s: params.spin.toFixed(2),
      d: params.diskDensity.toFixed(2),
      l: params.lensing.toFixed(2),
      t: params.timeScale.toFixed(2),
      z: params.zoom.toFixed(2),
      tr: params.showTrails ? '1' : '0',
      jt: params.showJets ? '1' : '0',
      gr: params.showGrid ? '1' : '0',
    });
    const canonicalPath = '/lab/001-black-hole';
    const shareUrl = `${window.location.origin}${canonicalPath}?${sp.toString()}`;
    try {
      window.history.replaceState({}, '', `${canonicalPath}?${sp.toString()}`);
    } catch {
      // Ignore history restrictions in embedded frames
    }
    const copied = await copyTextToClipboard(shareUrl);
    if (copied) {
      setCopiedPreset(true);
      setTimeout(() => setCopiedPreset(false), 2200);
    }
  };

  const frameWrapperClass =
    aspectFrame === '9:16'
      ? 'h-full aspect-[9/16] max-w-full mx-auto border-x border-white/[0.22]'
      : aspectFrame === '16:9'
        ? 'w-full max-w-[1280px] aspect-video max-h-full mx-auto border border-white/[0.22]'
        : 'w-full h-full';

  return (
    <div
      id="main-content"
      ref={stageRef}
      className={`relative flex flex-col bg-[#030407] overflow-hidden ${
        cinemaMode || isFullscreen ? 'h-[100dvh]' : 'h-[calc(100dvh-56px)]'
      }`}
    >
      {creatorMode && !cinemaMode && (
        <CreatorBar
          lang={lang}
          telemetry={telemetry}
          aspectFrame={aspectFrame}
          isRecording={isRecording}
          recordingSec={recordingSec}
          onChangeAspect={setAspectFrame}
          onToggleRecord={handleToggleRecordVideo}
          onScreenshot={handleScreenshot}
          onEnterCinema={() => onToggleCinema(true)}
          onLoadLocalHtml={onLoadLocalHtml}
          onExit={onExitCreatorMode}
        />
      )}

      <div className="relative flex-1 flex items-center justify-center overflow-hidden">
        <div className={`relative transition-all duration-200 ${frameWrapperClass}`}>
          <BlackHoleCanvas
            ref={canvasHandleRef}
            params={params}
            qualityMode={qualityMode}
            isPaused={isPaused}
            onTelemetry={setTelemetry}
            onUserInteract={handleManualTakeover}
            onZoomChange={(nextZoom) => updateParam('zoom', nextZoom)}
          />

          {snapshotFlash && (
            <div className="pointer-events-none absolute inset-0 bg-white/25 transition-opacity duration-200" />
          )}

          {/* Minimal Top-Start Back + Title with Scrim for Constant Readability */}
          {!cinemaMode && (
            <div className="absolute top-4 start-4 sm:top-5 sm:start-5 z-10 flex items-center gap-2.5 bg-[#050507]/75 backdrop-blur-md border border-white/[0.1] rounded-xl px-2.5 py-2 shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
              <button
                type="button"
                onClick={onBackToGallery}
                className="p-1.5 rounded-lg bg-[#0B0B0F] border border-white/[0.12] text-zinc-200 hover:text-white hover:border-white/[0.25] transition-colors cursor-pointer"
                aria-label={isAr ? 'العودة للمعرض' : 'Back to Exhibition'}
              >
                {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
              </button>
              <div className="pointer-events-none pe-1">
                <div className="text-[11px] text-zinc-400">
                  <span className="font-mono-tabular">01</span> ·{' '}
                  {isAr ? 'الفضاء · ' : 'Astrophysics · '}
                  <span dir="ltr">WebGL 3D</span>
                </div>
                <h1 className="font-display text-sm sm:text-base font-semibold text-white leading-tight">
                  {isAr ? 'الثقب الأسود النسبي 3D' : 'Gargantua 3D · Black Hole'}
                </h1>
              </div>
            </div>
          )}

          {/* Subtle Top-End Corner Actions (always accessible above Controls drawer) */}
          {!cinemaMode && (
            <div className="absolute top-4 end-4 sm:top-5 sm:end-5 z-20 flex items-center gap-2">
              {adjacent.next && (
                <button
                  type="button"
                  onClick={() => onSelectExperiment(adjacent.next!.id)}
                  title={isAr ? adjacent.next.titleAr : adjacent.next.titleEn}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B0B0F]/92 border border-white/[0.11] text-xs font-medium text-zinc-300 hover:text-white hover:border-white/[0.22] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{isAr ? 'التجربة التالية' : 'Next Lab'}</span>
                  {isAr ? (
                    <ChevronLeft className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
                className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[#0B0B0F]/92 border border-white/[0.11] text-zinc-300 hover:text-white hover:border-white/[0.22] transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <a
                href={getExperimentSourceUrl('001-black-hole')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B0B0F]/92 border border-white/[0.11] text-xs font-medium text-zinc-300 hover:text-white hover:border-white/[0.22] transition-colors whitespace-nowrap"
              >
                <span>{isAr ? 'الكود المفتوح' : 'Source'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {cinemaMode && (
            <div className="pointer-events-none absolute top-4 start-5 text-[11px] font-mono-tabular text-zinc-300/45 tracking-wide">
              QOR
            </div>
          )}

          {/* Auto-Explore Act Subtitle */}
          {tourActive && (
            <div
              className={`pointer-events-none absolute inset-x-4 flex justify-center ${
                cinemaMode ? 'bottom-6' : 'bottom-24'
              }`}
            >
              <div className="surface-elevated w-full max-w-md rounded-xl px-4 py-3 text-center space-y-2">
                <div className="flex items-center justify-between text-xs gap-3">
                  <span className="font-semibold text-white truncate">
                    {isAr ? currentAct.titleAr : currentAct.titleEn}
                  </span>
                  <span className="font-mono-tabular text-zinc-400 shrink-0">
                    {Math.floor(tourElapsed)}s / {AUTO_TOUR_DURATION_SEC}s
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {isAr ? currentAct.captionAr : currentAct.captionEn}
                </p>
                <div className="h-1 w-full bg-white/[0.1] rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-white transition-transform duration-150 ${
                      isAr ? 'origin-right' : 'origin-left'
                    }`}
                    style={{
                      transform: `scaleX(${Math.min(1, tourElapsed / AUTO_TOUR_DURATION_SEC)})`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {takeoverNotice && !cinemaMode && (
            <div className="pointer-events-none absolute bottom-24 inset-x-4 flex justify-center">
              <div className="surface-elevated border-white/[0.24] rounded-lg px-4 py-2 text-xs text-zinc-100">
                {isAr
                  ? 'التحكم بيدك الآن — اسحب لتدوير 360° أو انقر لإطلاق النجوم'
                  : 'You have control — drag to orbit 360° or tap to launch 3D stars'}
              </div>
            </div>
          )}

          {!cinemaMode && !tourActive && !hasInteracted && (
            <div className="pointer-events-none absolute bottom-24 inset-x-4 flex justify-center">
              <p className="text-xs text-zinc-300/90 bg-[#0B0B0F]/92 px-3.5 py-1.5 rounded-lg border border-white/[0.1]">
                {isAr
                  ? 'اسحب لتدوير الكاميرا 360° · انقر لإطلاق نجوم 3D · قرّب بالعجلة أو بإصبعين'
                  : 'Drag to orbit 360° · Tap to launch 3D stars · Scroll or pinch to zoom'}
              </p>
            </div>
          )}

          {/* Clean Public Floating Control Dock */}
          {!cinemaMode && (
            <div className="absolute bottom-4 sm:bottom-5 inset-x-3 sm:inset-x-4 flex justify-center z-10 pointer-events-none pb-[env(safe-area-inset-bottom)]">
              <div className="surface-elevated pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl max-w-full overflow-x-auto">
                <Button variant="accent" size="md" onClick={startOrToggleTour}>
                  <Compass className="w-4 h-4" />
                  <span>
                    {tourActive
                      ? isAr
                        ? 'إيقاف الجولة'
                        : 'Stop Tour'
                      : isAr
                        ? 'جولة 3D'
                        : '3D Tour'}
                  </span>
                </Button>

                <div className="w-px h-6 bg-white/[0.1] mx-0.5" aria-hidden="true" />

                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    handleManualTakeover();
                    setIsPaused(false);
                    canvasHandleRef.current?.launchBurst();
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {isAr ? 'إطلاق نجوم' : 'Launch Stars'}
                  </span>
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume' : 'Pause'}
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </Button>

                <Button
                  variant={audioEnabled ? 'secondary' : 'ghost'}
                  size="icon"
                  onClick={handleToggleAudio}
                  aria-pressed={audioEnabled}
                  aria-label={
                    audioEnabled
                      ? lang === 'ar'
                        ? 'كتم المؤثرات التفاعلية'
                        : 'Mute Physics SFX'
                      : lang === 'ar'
                        ? 'تفعيل المؤثرات التفاعلية'
                        : 'Enable Physics SFX'
                  }
                  title={
                    audioEnabled
                      ? lang === 'ar'
                        ? 'كتم المؤثرات (M)'
                        : 'Mute SFX (M)'
                      : lang === 'ar'
                        ? 'مؤثرات تفاعلية (M)'
                        : 'Interactive Physics SFX (M)'
                  }
                >
                  {audioEnabled ? (
                    <Volume2 className="w-4 h-4 text-white" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleReset}
                  aria-label="Reset simulation"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>

                <Button
                  variant={controlsOpen ? 'secondary' : 'ghost'}
                  size="md"
                  aria-expanded={controlsOpen}
                  onClick={() => setControlsOpen((o) => !o)}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>{isAr ? 'التحكم' : 'Controls'}</span>
                </Button>
              </div>
            </div>
          )}

          {!cinemaMode && controlsOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setControlsOpen(false)}
                className="sm:hidden absolute inset-0 z-10 bg-black/55"
              />
              <ControlDrawer
                lang={lang}
                params={params}
                qualityMode={qualityMode}
                copiedPreset={copiedPreset}
                onUpdateParam={updateParam}
                onApplyPreset={(preset) => {
                  handleManualTakeover();
                  setParams(preset);
                }}
                onCameraPreset={(preset: BlackHoleCameraPreset) => {
                  handleManualTakeover();
                  canvasHandleRef.current?.setCameraPreset(preset);
                }}
                onChangeQuality={setQualityMode}
                onSpawnBinary={() => {
                  handleManualTakeover();
                  setIsPaused(false);
                  canvasHandleRef.current?.spawnBinary();
                }}
                onSharePreset={handleSharePreset}
                onClose={() => setControlsOpen(false)}
              />
            </>
          )}

          {/* Hover-Revealed Cinema Exit Bar (Creator Cinema Mode) */}
          {cinemaMode && (
            <div className="absolute top-4 end-4 flex items-center gap-2 opacity-20 hover:opacity-100 transition-opacity duration-200">
              <Button variant="secondary" size="sm" onClick={startOrToggleTour}>
                <Compass className="w-3.5 h-3.5 text-zinc-200" />
                <span>{tourActive ? 'Stop Tour' : 'Auto-Explore'}</span>
              </Button>
              <Button
                variant={isRecording ? 'accent' : 'secondary'}
                size="sm"
                onClick={handleToggleRecordVideo}
              >
                {isRecording ? <Square className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                <span>{isRecording ? `${recordingSec}s` : 'Rec'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onToggleCinema(false)}>
                <Eye className="w-3.5 h-3.5" />
                <span>Exit (H)</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
