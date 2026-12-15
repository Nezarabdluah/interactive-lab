import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { getExperimentSourceUrl } from '../../config/site';
import { Button } from '../../design-system/Button';
import { SegmentedControl } from '../../design-system/SegmentedControl';
import {
  AspectFrame,
  ExperimentRecord,
  Language,
  getAdjacentLiveExperiments,
} from '../../domain/experiments';
import { copyTextToClipboard } from '../../utils/clipboard';

interface Props {
  lang: Language;
  experiment?: ExperimentRecord;
  previewDraftPath?: string;
  localPreview?: { name: string; htmlContent: string } | null;
  cinemaMode: boolean;
  creatorMode: boolean;
  onBack: () => void;
  onSelectExperiment: (experimentId: string) => void;
  onLoadLocalHtml: (name: string, content: string) => void;
  onToggleCinema: (next: boolean) => void;
  onExitCreatorMode: () => void;
}

const STUDIO_PREVIEW_BRIDGE_PATH = '/studio-preview/index.html';

export const HtmlExperimentStage: React.FC<Props> = ({
  lang,
  experiment,
  previewDraftPath,
  localPreview,
  cinemaMode,
  creatorMode,
  onBack,
  onSelectExperiment,
  onLoadLocalHtml,
  onToggleCinema,
  onExitCreatorMode,
}) => {
  const isAr = lang === 'ar';
  const stageRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const studioBridgeReadyRef = useRef(false);
  const studioRenderIdRef = useRef(0);
  const [aspectFrame, setAspectFrame] = useState<AspectFrame>('full');
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const adjacent = experiment
    ? getAdjacentLiveExperiments(experiment.id)
    : { prev: null, next: null };
  const hasDistinctPrev =
    Boolean(adjacent.prev) && adjacent.prev?.id !== adjacent.next?.id;

  const safePreviewDraftPath =
    previewDraftPath && /^\/preview-drafts\/\d{3,4}-[a-z0-9-]+$/.test(previewDraftPath)
      ? previewDraftPath
      : undefined;

  const safeHtmlPath =
    safePreviewDraftPath ??
    (experiment?.htmlPath &&
    /^\/experiments\/[a-z0-9/_-]+\.html$/.test(experiment.htmlPath)
      ? experiment.htmlPath
      : undefined);

  const postLocalPreviewToBridge = useCallback(() => {
    if (!localPreview || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      {
        type: 'qor:studio-render',
        renderId: studioRenderIdRef.current,
        html: localPreview.htmlContent,
      },
      window.location.origin
    );
  }, [localPreview]);

  useEffect(() => {
    setIframeLoaded(false);
    if (localPreview) {
      studioRenderIdRef.current += 1;
      if (studioBridgeReadyRef.current) {
        postLocalPreviewToBridge();
      }
    } else {
      studioBridgeReadyRef.current = false;
    }
  }, [safeHtmlPath, localPreview, postLocalPreviewToBridge]);

  useEffect(() => {
    if (!localPreview) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as
        | { type?: string; renderId?: number }
        | null
        | undefined;
      if (data?.type === 'qor:studio-preview-ready') {
        studioBridgeReadyRef.current = true;
        postLocalPreviewToBridge();
      } else if (
        data?.type === 'qor:studio-preview-loaded' &&
        data.renderId === studioRenderIdRef.current
      ) {
        setIframeLoaded(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [localPreview, postLocalPreviewToBridge]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!creatorMode) {
      setAspectFrame('full');
      if (cinemaMode) onToggleCinema(false);
    }
  }, [creatorMode, cinemaMode, onToggleCinema]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in embedded preview iframes
    }
  };

  const handleRestartSimulation = () => {
    setIframeLoaded(false);
    if (localPreview) {
      studioBridgeReadyRef.current = false;
      studioRenderIdRef.current += 1;
    }
    setIframeKey((k) => k + 1);
  };

  const handleIframeLoad = () => {
    if (localPreview) {
      studioBridgeReadyRef.current = true;
      postLocalPreviewToBridge();
    } else {
      setIframeLoaded(true);
    }
  };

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
      } else if (e.key === 'f' || e.key === 'F') {
        void handleToggleFullscreen();
      } else if (e.key === 'r' || e.key === 'R') {
        handleRestartSimulation();
      } else if (e.key === 'Escape' && cinemaMode) {
        onToggleCinema(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [creatorMode, cinemaMode, onToggleCinema]);

  const title = localPreview
    ? localPreview.name.replace(/\.html$/i, '')
    : experiment
      ? isAr
        ? experiment.titleAr
        : experiment.titleEn
      : 'Experiment';

  const handleShareLink = async () => {
    if (!experiment) return;
    const shareUrl = `${window.location.origin}/lab/${experiment.id}`;
    const copied = await copyTextToClipboard(shareUrl);
    if (copied) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDownloadOffline = () => {
    if (localPreview) {
      const blob = new Blob([localPreview.htmlContent], {
        type: 'text/html;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = localPreview.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return;
    }
    if (safeHtmlPath && experiment) {
      const a = document.createElement('a');
      a.href = safeHtmlPath;
      a.download = `${experiment.id}.html`;
      a.click();
    }
  };

  const handleLocalFileSwap = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onLoadLocalHtml(file.name, text);
    e.target.value = '';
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
      {/* Hidden Creator Capture Bar */}
      {creatorMode && !cinemaMode && (
        <div className="z-20 border-b border-white/[0.12] bg-[#0B0B0F]/95 backdrop-blur-md px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-white">
              {localPreview
                ? isAr
                  ? 'معاينة وتصوير ملف محلي (خاص)'
                  : 'Local HTML Studio Preview'
                : isAr
                  ? 'وضع المبدع (خاص)'
                  : 'Creator Studio'}
            </span>
            <span className="text-zinc-600" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-zinc-400 truncate max-w-[220px]">
              {title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,text/html"
              className="hidden"
              onChange={handleLocalFileSwap}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <FolderOpen className="w-3.5 h-3.5 text-zinc-200" />
              <span>{isAr ? 'تحميل ملف .html' : 'Test Local .html'}</span>
            </Button>
            <SegmentedControl
              value={aspectFrame}
              onChange={setAspectFrame}
              ariaLabel="Aspect Frame"
              options={[
                { value: 'full', label: 'Full' },
                { value: '16:9', label: '16:9' },
                { value: '9:16', label: '9:16' },
              ]}
            />
            {aspectFrame === '9:16' && (
              <Button
                variant={showSafeZone ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setShowSafeZone((s) => !s)}
                title={isAr ? 'إظهار حدود أزرار ريلز وشورتس' : 'Toggle Reels / Shorts safe-zone guide'}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{isAr ? 'دليل ريلز' : 'Safe Zone'}</span>
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => onToggleCinema(true)}>
              <EyeOff className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصوير نظيف (H)' : 'Cinema (H)'}</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onExitCreatorMode}
              aria-label="Exit Creator Studio"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Clean Minimal Top Strip for Published HTML Experiment */}
      {!cinemaMode && (
        <div className="z-10 border-b border-white/[0.07] bg-[#050507]/90 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="p-1.5 rounded-lg bg-[#0B0B0F] border border-white/[0.1] text-zinc-300 hover:text-white hover:border-white/[0.22] transition-colors cursor-pointer shrink-0"
              aria-label={isAr ? 'العودة للتجارب' : 'Back to Experiments'}
            >
              {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            </button>
            <h1 className="font-display text-sm sm:text-base font-semibold text-white truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!localPreview && hasDistinctPrev && adjacent.prev && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSelectExperiment(adjacent.prev!.id)}
                title={isAr ? adjacent.prev.titleAr : adjacent.prev.titleEn}
                aria-label={isAr ? 'التجربة السابقة' : 'Previous Lab'}
              >
                {isAr ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronLeft className="w-3.5 h-3.5" />
                )}
              </Button>
            )}

            {!localPreview && adjacent.next && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSelectExperiment(adjacent.next!.id)}
                title={isAr ? adjacent.next.titleAr : adjacent.next.titleEn}
                aria-label={isAr ? 'التجربة التالية' : 'Next Lab'}
              >
                <span className="hidden lg:inline">
                  {isAr ? 'التجربة التالية' : 'Next Lab'}
                </span>
                {isAr ? (
                  <ChevronLeft className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={handleRestartSimulation}
              aria-label={isAr ? 'إعادة تشغيل المحاكاة' : 'Restart simulation'}
              title={isAr ? 'إعادة تشغيل المحاكاة' : 'Restart simulation'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>

            {experiment && !localPreview && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleShareLink}
                aria-label={isAr ? 'مشاركة رابط التجربة' : 'Share experiment link'}
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
                <span className="hidden md:inline">
                  {copiedLink
                    ? isAr
                      ? 'تم النسخ'
                      : 'Copied'
                    : isAr
                      ? 'مشاركة'
                      : 'Share'}
                </span>
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                {isFullscreen
                  ? isAr
                    ? 'تصغير'
                    : 'Exit'
                  : isAr
                    ? 'ملء الشاشة'
                    : 'Fullscreen'}
              </span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownloadOffline}
              aria-label={isAr ? 'تنزيل أوفلاين' : 'Download Offline HTML'}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isAr ? 'تنزيل أوفلاين' : 'Offline HTML'}
              </span>
            </Button>

            {experiment && !localPreview && experiment.videoUrl && (
              <a
                href={experiment.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#121218] border border-white/[0.11] text-xs font-medium text-zinc-200 hover:text-white hover:border-white/[0.2] transition-colors whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                <span className="hidden md:inline">{isAr ? 'الفيديو' : 'Video'}</span>
              </a>
            )}

            {experiment && !localPreview && !safePreviewDraftPath && (
              <a
                href={getExperimentSourceUrl(experiment.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#121218] border border-white/[0.11] text-xs font-medium text-zinc-200 hover:text-white hover:border-white/[0.2] transition-colors whitespace-nowrap"
              >
                <span>GitHub</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Sandboxed Standalone HTML Viewport */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-[#030407]">
        <div className={`relative transition-all duration-200 ${frameWrapperClass}`}>
          {!iframeLoaded && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#050507] text-xs font-mono-tabular text-zinc-500">
              {isAr ? 'جارٍ تشغيل المحاكاة...' : 'Initializing simulation...'}
            </div>
          )}

          <iframe
            ref={iframeRef}
            key={`${localPreview ? 'studio-preview' : safeHtmlPath ?? 'empty'}-${iframeKey}`}
            title={title}
            src={localPreview ? STUDIO_PREVIEW_BRIDGE_PATH : safeHtmlPath}
            sandbox={
              localPreview
                ? 'allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-downloads allow-modals'
                : 'allow-scripts allow-forms allow-pointer-lock allow-downloads allow-modals'
            }
            referrerPolicy="no-referrer"
            onLoad={handleIframeLoad}
            className="w-full h-full border-0 bg-[#050507]"
          />

          {creatorMode && aspectFrame === '9:16' && showSafeZone && !cinemaMode && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 border-2 border-dashed border-white/20"
            >
              <div className="absolute inset-x-0 top-0 h-[12%] bg-red-500/10 border-b border-dashed border-red-400/35 flex items-end justify-center pb-1 text-[10px] font-mono-tabular text-red-200/80">
                TOP UI / STATUS
              </div>
              <div className="absolute right-0 top-[42%] bottom-[22%] w-[18%] bg-red-500/10 border-s border-y border-dashed border-red-400/35 flex items-center justify-center text-[9px] font-mono-tabular text-red-200/80">
                ICONS
              </div>
              <div className="absolute inset-x-0 bottom-0 h-[22%] bg-red-500/10 border-t border-dashed border-red-400/35 flex items-start justify-center pt-1 text-[10px] font-mono-tabular text-red-200/80">
                CAPTION / REELS SAFE ZONE
              </div>
            </div>
          )}

          {cinemaMode && (
            <>
              <div className="pointer-events-none absolute top-4 start-5 text-[11px] font-mono-tabular text-zinc-300/45 tracking-[0.14em]">
                QOR
              </div>
              <div className="absolute top-4 end-4 opacity-20 hover:opacity-100 transition-opacity duration-200">
                <Button variant="secondary" size="sm" onClick={() => onToggleCinema(false)}>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Exit (H)</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
