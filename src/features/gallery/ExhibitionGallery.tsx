import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Atom,
  ChevronDown,
  Clock,
  Compass,
  Cpu,
  Gamepad2,
  Maximize2,
  Orbit,
  Play,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { SITE_CONFIG, getExperimentSourceUrl } from '../../config/site';
import { Button } from '../../design-system/Button';
import {
  ALL_EXPERIMENTS,
  ExperimentTrack,
  Language,
  TRACK_OPTIONS,
  formatPlatformLabel,
} from '../../domain/experiments';
import {
  BlackHoleCanvas,
  BlackHoleCanvasHandle,
} from '../../experiments/blackHole/BlackHoleCanvas';
import { DEFAULT_BLACK_HOLE_PARAMS } from '../../experiments/blackHole/tourScript';

interface Props {
  lang: Language;
  routeNotice?: { en: string; ar: string } | null;
  onDismissNotice?: () => void;
  onOpenLab: (experimentId: string) => void;
}

const NOOP = () => {};
const INITIAL_VISIBLE_COUNT = 12;

function TrackIcon({
  track,
  className = 'w-3.5 h-3.5',
}: {
  track: Exclude<ExperimentTrack, 'all'>;
  className?: string;
}) {
  switch (track) {
    case 'space':
      return <Orbit className={className} />;
    case 'physics':
      return <Atom className={className} />;
    case 'engineering':
      return <Cpu className={className} />;
    case 'art-math':
      return <Compass className={className} />;
    case 'games':
      return <Gamepad2 className={className} />;
  }
}

export const ExhibitionGallery: React.FC<Props> = ({
  lang,
  routeNotice,
  onDismissNotice,
  onOpenLab,
}) => {
  const isAr = lang === 'ar';
  const [track, setTrack] = useState<ExperimentTrack>('all');
  const [liveOnly, setLiveOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const heroCanvasRef = useRef<BlackHoleCanvasHandle | null>(null);

  const heroParams = useMemo(
    () => ({
      ...DEFAULT_BLACK_HOLE_PARAMS,
      zoom: 1.08,
      diskDensity: 1.24,
      lensing: 1.3,
    }),
    []
  );

  // Press "/" anywhere to jump straight to search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Reveal quiet Back-to-Top button on long catalog scrolls
  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 650);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const liveExperiments = useMemo(
    () =>
      ALL_EXPERIMENTS.filter((e) => e.status === 'live').sort(
        (a, b) => b.day - a.day
      ),
    []
  );

  const liveCount = liveExperiments.length;
  const latestLive = liveExperiments[0] ?? ALL_EXPERIMENTS[0];

  const trackCounts = useMemo(() => {
    const counts: Record<ExperimentTrack, number> = {
      all: ALL_EXPERIMENTS.length,
      space: 0,
      physics: 0,
      engineering: 0,
      'art-math': 0,
      games: 0,
    };
    for (const item of ALL_EXPERIMENTS) {
      counts[item.track] += 1;
    }
    return counts;
  }, []);

  const totalCount = ALL_EXPERIMENTS.length;
  const isFiltering = liveOnly || track !== 'all' || query.trim().length > 0;

  const filtered = useMemo(() => {
    return ALL_EXPERIMENTS.filter((item) => {
      if (liveOnly && item.status !== 'live') return false;
      if (track !== 'all' && item.track !== track) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        item.id.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.titleAr.toLowerCase().includes(q) ||
        item.summaryEn.toLowerCase().includes(q) ||
        item.summaryAr.toLowerCase().includes(q) ||
        String(item.day).padStart(2, '0').includes(q)
      );
    });
  }, [track, liveOnly, query]);

  const visibleItems = useMemo(() => {
    if (isFiltering || showAllUpcoming) return filtered;
    return filtered.slice(0, INITIAL_VISIBLE_COUNT);
  }, [filtered, isFiltering, showAllUpcoming]);

  const remainingCount = filtered.length - visibleItems.length;

  const trackLabel = (t: ExperimentTrack) => {
    const opt = TRACK_OPTIONS.find((o) => o.value === t);
    if (!opt) return t;
    return isAr ? opt.labelAr : opt.labelEn;
  };

  const progressPct = Math.round((liveCount / ALL_EXPERIMENTS.length) * 100);

  return (
    <main
      id="main-content"
      className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-12 lg:py-16 space-y-16 sm:space-y-24"
    >
      {routeNotice && (
        <div
          role="status"
          className="surface-card border-white/[0.18] rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm text-zinc-200 -mb-8 sm:-mb-16"
        >
          <span>{isAr ? routeNotice.ar : routeNotice.en}</span>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss notice'}
              className="p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* =====================================================================
          HERO EXHIBITION — Mobile-First Interactive Stage + Asymmetric Desktop
         ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between gap-6 lg:gap-10 py-1 lg:py-2">
          <div className="space-y-4 sm:space-y-5">
            <p className="inline-flex items-center gap-2 text-xs text-zinc-300 font-medium">
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"
                aria-hidden="true"
              />
              <span>
                {isAr
                  ? `الموسم 01 · ${totalCount} تجربة مفتوحة المصدر`
                  : `Season 01 · ${totalCount} Open-Source Web Experiments`}
              </span>
            </p>

            <h1 className="font-display text-3xl sm:text-5xl xl:text-[54px] font-bold text-white leading-[1.12] sm:leading-[1.07] text-balance">
              {isAr
                ? 'عوالم تفاعلية مبنية بالكود — جرّبها مباشرة.'
                : 'Interactive worlds built in code.'}
            </h1>

            <p className="text-sm sm:text-base text-zinc-300/90 leading-relaxed max-w-md">
              {isAr
                ? `مختبر مفتوح المصدر يضم ${totalCount} محاكاة في الفضاء والفيزياء والهندسة والفن — تُطلق يومياً لتجربها في متصفحك.`
                : `A curated laboratory of ${totalCount} real-time simulations spanning astrophysics, optics, engineering, and generative geometry — released daily with open-source code.`}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="primary"
                size="lg"
                onClick={() => onOpenLab(latestLive.id)}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {liveCount > 1
                    ? isAr
                      ? `أحدث تجربة · اليوم ${String(latestLive.day).padStart(2, '0')}`
                      : `Latest · Day ${String(latestLive.day).padStart(2, '0')}`
                    : isAr
                      ? 'شغّل التجربة 01'
                      : 'Launch Lab 01'}
                </span>
              </Button>

              <a
                href="#season-index"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <span>
                  {isAr ? `استعرض الـ ${totalCount} تجربة` : 'Browse All Labs'}
                </span>
                <ArrowDown className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Quantitative Strip — Desktop Bottom of Left Column */}
          <div className="hidden lg:block space-y-5 pt-8 border-t border-white/[0.08]">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="font-mono-tabular text-2xl font-semibold text-white">
                  {totalCount}
                </div>
                <div className="text-xs text-zinc-400 mt-1">
                  {isAr ? 'تجربة مصممة' : 'Catalog Labs'}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-semibold text-white">
                  {String(liveCount).padStart(2, '0')}
                </div>
                <div className="text-xs text-zinc-400 mt-1">
                  {isAr ? 'متاحة اليوم' : 'Live Today'}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-semibold text-white">
                  {SITE_CONFIG.license}
                </div>
                <div className="text-xs text-zinc-400 mt-1">
                  {isAr ? 'مفتوحة المصدر' : 'Open Source'}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>
                  {isAr
                    ? `تقدّم الإطلاق اليومي · ${liveCount} من ${totalCount}`
                    : `Daily Release Progress · ${liveCount} of ${totalCount}`}
                </span>
                <span className="font-mono-tabular text-zinc-200">{progressPct}%</span>
              </div>
              <div className="h-[2px] w-full bg-white/[0.08] overflow-hidden rounded-full">
                <div
                  className="h-full bg-gradient-to-r from-zinc-400 to-white"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Interactive Black Hole Stage — Visible Above the Fold on iPhone */}
        <div className="lg:col-span-7 relative h-[350px] sm:h-[470px] lg:h-auto lg:min-h-[510px] rounded-2xl overflow-hidden border border-white/[0.13] bg-[#030407] shadow-[0_28px_90px_rgba(0,0,0,0.8)]">
          <BlackHoleCanvas
            ref={heroCanvasRef}
            params={heroParams}
            qualityMode="auto"
            isPaused={false}
            lockTouchScroll={false}
            onTelemetry={NOOP}
            onUserInteract={NOOP}
          />

          <div className="pointer-events-none absolute top-3.5 sm:top-4 inset-x-3.5 sm:inset-x-5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-zinc-100 bg-[#050507]/85 backdrop-blur-md px-3 py-1 rounded-md border border-white/[0.12]">
              <span className="font-mono-tabular text-zinc-400">01</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span>{isAr ? 'غارغانتوا' : 'Gargantua'}</span>
              <span dir="ltr" className="text-zinc-400 text-[11px]">
                3D · WebGL
              </span>
            </span>
          </div>

          <div className="absolute bottom-3.5 sm:bottom-4 inset-x-3.5 sm:inset-x-5 flex items-center justify-between gap-2">
            <span className="pointer-events-none text-[11px] sm:text-xs text-zinc-200 bg-[#050507]/85 backdrop-blur-md px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/[0.12] truncate">
              {isAr
                ? 'اسحب للتدوير · انقر للنجوم'
                : 'Drag to orbit · Tap for stars'}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => heroCanvasRef.current?.launchBurst()}
                aria-label={isAr ? 'إطلاق دفعة نجوم' : 'Launch star burst'}
                title={isAr ? 'إطلاق دفعة نجوم' : 'Launch star burst'}
              >
                <Sparkles className="w-3.5 h-3.5 text-zinc-100" />
                <span className="hidden sm:inline">
                  {isAr ? 'إطلاق نجوم' : 'Burst'}
                </span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => onOpenLab('001-black-hole')}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'افتح المختبر' : 'Full Lab'}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Quantitative Strip (below interactive stage so Black Hole stays above the fold) */}
        <div className="lg:hidden surface-card rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="font-mono-tabular text-lg font-semibold text-white">
                {totalCount}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {isAr ? 'تجربة مصممة' : 'Catalog Labs'}
              </div>
            </div>
            <div className="border-x border-white/[0.08]">
              <div className="font-mono-tabular text-lg font-semibold text-white">
                {String(liveCount).padStart(2, '0')}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {isAr ? 'متاحة اليوم' : 'Live Today'}
              </div>
            </div>
            <div>
              <div className="font-mono-tabular text-lg font-semibold text-white">
                {SITE_CONFIG.license}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {isAr ? 'مفتوحة المصدر' : 'Open Source'}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>
                {isAr
                  ? `تقدّم الإطلاق اليومي · ${liveCount} من ${totalCount}`
                  : `Daily Release Progress · ${liveCount} of ${totalCount}`}
              </span>
              <span className="font-mono-tabular text-zinc-200">{progressPct}%</span>
            </div>
            <div className="h-[2px] w-full bg-white/[0.08] overflow-hidden rounded-full">
              <div
                className="h-full bg-gradient-to-r from-zinc-400 to-white"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          LIVE SHOWCASE — Highlighted Playable Experiments
         ===================================================================== */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white">
              {isAr
                ? `التجارب المتاحة الآن (${liveCount})`
                : `Live Now (${liveCount})`}
            </h2>
          </div>
          <span className="text-xs text-zinc-400">
            {isAr ? 'تعمل مباشرة في المتصفح' : 'Playable straight in your browser'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {liveExperiments.map((exp) => (
            <article
              key={exp.id}
              onClick={() => onOpenLab(exp.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenLab(exp.id);
                }
              }}
              className="group surface-card rounded-2xl overflow-hidden border border-white/[0.11] hover:border-white/[0.26] transition-all duration-200 cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <div className="relative aspect-[16/9] w-full bg-[#050507] overflow-hidden border-b border-white/[0.08]">
                <img
                  src={exp.cover || SITE_CONFIG.assets.blackHoleCover}
                  alt={isAr ? exp.titleAr : exp.titleEn}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F]/80 via-transparent to-transparent" />
                <div className="absolute top-3 start-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#050507]/85 backdrop-blur-md border border-white/[0.14] text-[11px] font-medium text-white">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>
                    {isAr
                      ? `اليوم ${String(exp.day).padStart(2, '0')} · متاح`
                      : `Day ${String(exp.day).padStart(2, '0')} · Live`}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                    <TrackIcon track={exp.track} className="w-3.5 h-3.5 text-zinc-300" />
                    <span>{trackLabel(exp.track)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPlatformLabel(exp.platform, lang)}</span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-white">
                    {isAr ? exp.titleAr : exp.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed line-clamp-2">
                    {isAr ? exp.summaryAr : exp.summaryEn}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.07]">
                  <a
                    href={getExperimentSourceUrl(exp.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors py-1 whitespace-nowrap"
                  >
                    <span>{isAr ? 'الكود المفتوح' : 'Source Code'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenLab(exp.id);
                    }}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isAr ? 'تشغيل الآن' : 'Launch'}</span>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* =====================================================================
          SEASON 01 EXHIBITION INDEX — All 30 Real Experiments
         ===================================================================== */}
      <section id="season-index" className="space-y-6 scroll-mt-20">
        {/* Clean Two-Row Header + Non-Wrapping Toolbar */}
        <div className="space-y-5 pb-6 border-b border-white/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs text-zinc-400 font-medium">
                {isAr ? 'فهرس المعرض' : 'Exhibition Index'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {isAr
                  ? `جدول الإطلاق اليومي (${totalCount} تجربة)`
                  : 'Daily Release Schedule'}
              </h2>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (query) setQuery('');
                    else searchInputRef.current?.blur();
                  }
                }}
                aria-label={isAr ? 'البحث في التجارب' : 'Search experiments'}
                placeholder={
                  isAr ? `ابحث في الـ ${totalCount} تجربة...` : 'Search labs (press /)'
                }
                className="w-full ps-9 pe-8 py-2.5 text-xs sm:text-sm bg-[#0B0B0F] border border-white/[0.11] rounded-xl text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-white/[0.32]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={liveOnly}
              onClick={() => setLiveOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                liveOnly
                  ? 'bg-white text-[#050507] border-transparent font-semibold'
                  : 'bg-[#0B0B0F] border-white/[0.1] text-zinc-300 hover:text-white hover:border-white/[0.22]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  liveOnly ? 'bg-emerald-600' : 'bg-emerald-400'
                }`}
                aria-hidden="true"
              />
              <span>
                {isAr ? `المتاحة الآن (${liveCount})` : `Live Only (${liveCount})`}
              </span>
            </button>

            <div
              role="group"
              aria-label={isAr ? 'تصفية حسب المسار' : 'Filter by Track'}
              className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0B0F] border border-white/[0.09] overflow-x-auto max-w-full"
            >
              {TRACK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={track === opt.value}
                  onClick={() => setTrack(opt.value)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    track === opt.value
                      ? 'bg-white/[0.14] text-white font-medium'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {opt.value !== 'all' && (
                    <TrackIcon track={opt.value} className="w-3.5 h-3.5 opacity-80" />
                  )}
                  <span>{trackLabel(opt.value)}</span>
                  <span className="font-mono-tabular text-[11px] opacity-65">
                    {trackCounts[opt.value]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm text-zinc-400">
              {isAr
                ? 'لا توجد تجربة مطابقة لهذا البحث.'
                : 'No experiments match that filter.'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTrack('all');
                setLiveOnly(false);
                setQuery('');
              }}
            >
              {isAr ? 'إظهار الكل' : 'Reset Filter'}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {visibleItems.map((exp) => {
                const isLive = exp.status === 'live';
                const isExpanded = !isLive && expandedId === exp.id;
                const dayStr = String(exp.day).padStart(2, '0');

                return (
                  <article
                    key={exp.id}
                    role="button"
                    tabIndex={0}
                    aria-expanded={!isLive ? isExpanded : undefined}
                    onClick={() =>
                      isLive
                        ? onOpenLab(exp.id)
                        : setExpandedId((prev) => (prev === exp.id ? null : exp.id))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isLive) onOpenLab(exp.id);
                        else
                          setExpandedId((prev) =>
                            prev === exp.id ? null : exp.id
                          );
                      }
                    }}
                    className={`group rounded-2xl p-4 sm:p-5 border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                      isLive
                        ? 'surface-card border-white/[0.16] hover:border-white/[0.3]'
                        : isExpanded
                          ? 'bg-[#0E0E14] border-white/[0.18]'
                          : 'bg-[#09090D] border-white/[0.07] hover:border-white/[0.16] hover:bg-[#0C0C12]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border font-mono-tabular text-xs font-semibold ${
                            isLive
                              ? 'bg-white text-[#050507] border-transparent'
                              : 'bg-[#121218] text-zinc-300 border-white/[0.09]'
                          }`}
                        >
                          {dayStr}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                              {isAr ? exp.titleAr : exp.titleEn}
                            </h3>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                            <span className="inline-flex items-center gap-1">
                              <TrackIcon track={exp.track} className="w-3 h-3" />
                              {trackLabel(exp.track)}
                            </span>
                            <span aria-hidden="true" className="text-zinc-600">·</span>
                            <span>{formatPlatformLabel(exp.platform, lang)}</span>
                          </div>
                          <p
                            className={`text-xs sm:text-sm text-zinc-400 leading-relaxed pt-0.5 ${
                              isExpanded ? '' : 'line-clamp-1'
                            }`}
                          >
                            {isAr ? exp.summaryAr : exp.summaryEn}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isLive ? (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenLab(exp.id);
                            }}
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>{isAr ? 'تشغيل' : 'Launch'}</span>
                          </Button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[11px] text-zinc-300 whitespace-nowrap">
                            <span>
                              {isAr ? `اليوم ${exp.day}` : `Day ${dayStr}`}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
                                isExpanded ? 'rotate-180 text-white' : ''
                              }`}
                            />
                          </span>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-4 pt-3.5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <span className="inline-flex items-center gap-1.5 text-zinc-400">
                          <Clock className="w-3.5 h-3.5 text-zinc-300" />
                          <span>
                            {isAr
                              ? `مجدولة للإطلاق في اليوم ${exp.day}`
                              : `Scheduled for Season 01 · Day ${dayStr}`}
                          </span>
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onOpenLab(exp.id)}
                          >
                            <span>{isAr ? 'بطاقة الإطلاق' : 'Release Card'}</span>
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => onOpenLab(latestLive.id)}
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>{isAr ? 'جرّب المتاح الآن' : 'Try Live Lab'}</span>
                          </Button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {remainingCount > 0 && (
              <div className="flex justify-center pt-2">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setShowAllUpcoming(true)}
                >
                  <span>
                    {isAr
                      ? `عرض كل التجارب المتبقية (+${remainingCount})`
                      : `Show all ${filtered.length} Season 01 labs`}
                  </span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Quiet Closing Callout for Daily Releases on GitHub & Channels */}
        <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs text-zinc-400 font-medium">
              {isAr ? 'إطلاق يومي · مفتوح المصدر' : 'Ongoing Open-Source Releases'}
            </p>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
              {isAr ? (
                <>
                  تابع الإطلاق اليومي للتجارب (
                  <span dir="ltr">{totalCount}+</span>) على GitHub
                </>
              ) : (
                'Follow daily releases and inspect every source file on GitHub'
              )}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {SITE_CONFIG.social.youtubeUrl && (
              <a
                href={SITE_CONFIG.social.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#121218] border border-white/[0.14] text-zinc-100 text-sm font-medium hover:bg-[#191922] hover:border-white/[0.26] transition-colors whitespace-nowrap"
              >
                <span>YouTube</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
            {SITE_CONFIG.social.facebookUrl && (
              <a
                href={SITE_CONFIG.social.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#121218] border border-white/[0.14] text-zinc-100 text-sm font-medium hover:bg-[#191922] hover:border-white/[0.26] transition-colors whitespace-nowrap"
              >
                <span>Facebook</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
            <a
              href={SITE_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#FAFAFA] text-[#050507] text-sm font-semibold hover:bg-white transition-colors whitespace-nowrap"
            >
              <span>{isAr ? 'نجمة على GitHub' : 'Star on GitHub'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={isAr ? 'العودة إلى الأعلى' : 'Back to top'}
          title={isAr ? 'العودة إلى الأعلى' : 'Back to top'}
          className="fixed bottom-20 end-5 z-20 p-2.5 rounded-xl bg-[#0E0E14]/92 backdrop-blur-md border border-white/[0.15] text-zinc-200 hover:text-white hover:border-white/[0.34] shadow-[0_12px_32px_rgba(0,0,0,0.65)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </main>
  );
};
