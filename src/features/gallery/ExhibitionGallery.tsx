import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Maximize2,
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

  const liveCount = useMemo(
    () => ALL_EXPERIMENTS.filter((e) => e.status === 'live').length,
    []
  );

  const latestLive = useMemo(
    () =>
      [...ALL_EXPERIMENTS]
        .filter((e) => e.status === 'live')
        .sort((a, b) => b.day - a.day)[0] ?? ALL_EXPERIMENTS[0],
    []
  );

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

  const trackLabel = (t: ExperimentTrack) => {
    const opt = TRACK_OPTIONS.find((o) => o.value === t);
    if (!opt) return t;
    const raw = isAr ? opt.labelAr : opt.labelEn;
    return raw.replace(/\s*\(\d+\)$/, '');
  };

  const progressPct = Math.round((liveCount / ALL_EXPERIMENTS.length) * 100);

  return (
    <main
      id="main-content"
      className="max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-24"
    >
      {routeNotice && (
        <div
          role="status"
          className="surface-card border-white/[0.18] rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm text-zinc-200 -mb-16"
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
          HERO EXHIBITION — Asymmetric Split + Live Interactive Black Hole
         ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between gap-10 py-2">
          <div className="space-y-6">
            <p className="inline-flex items-center gap-2 text-xs font-mono-tabular text-zinc-300 tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" aria-hidden="true" />
              {isAr
                ? `الموسم 01 · ${totalCount} تجربة مفتوحة المصدر`
                : `Season 01 · ${totalCount} Open-Source Web Experiments`}
            </p>

            <h1 className="font-display text-4xl sm:text-5xl xl:text-[54px] font-bold text-white leading-[1.07] text-balance">
              {isAr
                ? 'عوالم تفاعلية مبنية بالكود — جربها مباشرة.'
                : 'Interactive worlds built in code.'}
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-md">
              {isAr
                ? `مختبر مفتوح المصدر يضم ${totalCount} محاكاة في الفضاء والفيزياء والهندسة والفن البصري — تُطلق تدريجيًا لتجربها وتتعلم من كودها.`
                : `A curated laboratory of ${totalCount} real-time simulations spanning astrophysics, optics, engineering, and generative geometry — released daily with clean open-source code.`}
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
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
              >
                <span>
                  {isAr ? `استعرض الـ ${totalCount} تجربة` : 'Browse All Labs'}
                </span>
                <ArrowDown className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Crisp Quantitative Strip + Live Season Hairline Progress */}
          <div className="space-y-5 pt-8 border-t border-white/[0.08]">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <div className="font-mono-tabular text-2xl font-semibold text-white">
                  {totalCount}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  {isAr ? 'تجربة مصممة' : 'Catalog Labs'}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-semibold text-white">
                  {String(liveCount).padStart(2, '0')}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  {isAr ? 'متاحة اليوم' : 'Live Today'}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-2xl font-semibold text-white">
                  {SITE_CONFIG.license}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  {isAr ? 'مفتوحة المصدر' : 'Open Source'}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-500">
                <span>
                  {isAr
                    ? `تقدّم الإطلاق اليومي · ${liveCount} من ${ALL_EXPERIMENTS.length}`
                    : `Daily Release Progress · ${liveCount} of ${ALL_EXPERIMENTS.length}`}
                </span>
                <span className="text-zinc-400">{progressPct}%</span>
              </div>
              <div className="h-[2px] w-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-zinc-400 to-white"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Interactive Black Hole Stage */}
        <div className="lg:col-span-7 relative min-h-[380px] sm:min-h-[500px] rounded-2xl overflow-hidden border border-white/[0.11] bg-[#030407] shadow-[0_28px_90px_rgba(0,0,0,0.75)]">
          <BlackHoleCanvas
            ref={heroCanvasRef}
            params={heroParams}
            qualityMode="auto"
            isPaused={false}
            lockTouchScroll={false}
            onTelemetry={NOOP}
            onUserInteract={NOOP}
          />

          <div className="pointer-events-none absolute top-4 inset-x-5 flex items-center justify-between text-xs">
            <span className="font-mono-tabular text-zinc-200/95 bg-[#050507]/90 px-3 py-1 rounded-md border border-white/[0.1]">
              01 · {isAr ? 'غارغانتوا 3D — WebGL' : 'Gargantua 3D · WebGL'}
            </span>
          </div>

          <div className="absolute bottom-4 inset-x-4 sm:inset-x-5 flex items-center justify-between gap-2">
            <span className="pointer-events-none text-xs text-zinc-300/95 bg-[#050507]/90 px-3 py-1.5 rounded-lg border border-white/[0.1] truncate">
              {isAr
                ? 'اسحب لتدوير 360° · انقر لإطلاق نجوم'
                : 'Drag to orbit 360° · Tap to launch stars'}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => heroCanvasRef.current?.launchBurst()}
                aria-label={isAr ? 'إطلاق دفعة نجوم' : 'Launch star burst'}
                title={isAr ? 'إطلاق دفعة نجوم' : 'Launch star burst'}
              >
                <Sparkles className="w-3.5 h-3.5 text-zinc-200" />
                <span className="hidden sm:inline">
                  {isAr ? 'إطلاق نجوم' : 'Burst'}
                </span>
              </Button>
              <Button
                variant="accent"
                size="sm"
                onClick={() => onOpenLab('001-black-hole')}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'افتح المختبر الكامل' : 'Full Lab'}</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SEASON 01 EXHIBITION INDEX — All 30 Real Experiments
         ===================================================================== */}
      <section id="season-index" className="space-y-8 scroll-mt-20">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-6 border-b border-white/[0.08]">
          <div className="space-y-2">
            <p className="text-xs font-mono-tabular text-zinc-500">
              {isAr ? 'فهرس المعرض' : 'Exhibition Index'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              {isAr
                ? `جدول الإطلاق اليومي (${totalCount} تجربة)`
                : 'Daily Release Schedule'}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              aria-pressed={liveOnly}
              onClick={() => setLiveOnly((v) => !v)}
              className={`px-3 py-2 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                liveOnly
                  ? 'bg-white/[0.12] border-white/[0.3] text-white font-medium'
                  : 'bg-[#0B0B0F] border-white/[0.09] text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {isAr ? `المتاحة الآن (${liveCount})` : `Live Only (${liveCount})`}
            </button>

            <div
              role="group"
              aria-label={isAr ? 'تصفية حسب المسار' : 'Filter by Track'}
              className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0B0F] border border-white/[0.08]"
            >
              {TRACK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={track === opt.value}
                  onClick={() => setTrack(opt.value)}
                  className={`px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    track === opt.value
                      ? 'bg-white/[0.12] text-white font-medium'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {trackLabel(opt.value)}{' '}
                  <span className="font-mono-tabular text-[11px] opacity-65">
                    {trackCounts[opt.value]}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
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
                className="w-full ps-8 pe-8 py-2 text-xs bg-[#0B0B0F] border border-white/[0.09] rounded-lg text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-white/[0.24]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                  className="absolute top-1/2 -translate-y-1/2 end-2 p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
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
          <div className="divide-y divide-white/[0.07] border-b border-white/[0.07]">
            {filtered.map((exp) => {
              const isLive = exp.status === 'live';
              const isExpanded = !isLive && expandedId === exp.id;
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
                      else setExpandedId((prev) => (prev === exp.id ? null : exp.id));
                    }
                  }}
                  className={`group py-4 sm:py-5 px-3 -mx-3 rounded-xl transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    isLive
                      ? 'bg-white/[0.03] hover:bg-white/[0.05]'
                      : isExpanded
                        ? 'bg-white/[0.025]'
                        : 'hover:bg-white/[0.015]'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
                      <span
                        className={`font-mono-tabular text-xs sm:text-sm shrink-0 w-7 ${
                          isLive ? 'text-white font-semibold' : 'text-zinc-600'
                        }`}
                      >
                        {String(exp.day).padStart(2, '0')}
                      </span>

                      {/* Cover Thumbnail when available (or QOR default for featured live lab) */}
                      {(exp.cover || exp.id === '001-black-hole') && (
                        <div className="hidden sm:block w-16 h-10 rounded-md overflow-hidden border border-white/[0.12] bg-[#050507] shrink-0">
                          <img
                            src={exp.cover || SITE_CONFIG.assets.blackHoleCover}
                            alt={isAr ? exp.titleAr : exp.titleEn}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          <h3
                            className={`text-sm sm:text-base font-semibold truncate ${
                              isLive
                                ? 'text-white group-hover:text-zinc-200 transition-colors'
                                : 'text-zinc-200 group-hover:text-white transition-colors'
                            }`}
                          >
                            {isAr ? exp.titleAr : exp.titleEn}
                          </h3>
                          <span className="text-xs text-zinc-500">
                            {trackLabel(exp.track)} · {exp.platform}
                          </span>
                        </div>
                        <p
                          className={`text-xs sm:text-sm text-zinc-400 leading-relaxed ${
                            isExpanded ? '' : 'line-clamp-1'
                          }`}
                        >
                          {isAr ? exp.summaryAr : exp.summaryEn}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 ps-11 md:ps-0">
                      {isLive ? (
                        <>
                          <a
                            href={getExperimentSourceUrl(exp.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors px-2 py-1 whitespace-nowrap"
                          >
                            <span>{isAr ? 'الكود' : 'Code'}</span>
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
                            <span>{isAr ? 'تشغيل' : 'Launch'}</span>
                          </Button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-zinc-500 whitespace-nowrap">
                          <span>
                            {isAr
                              ? `الإطلاق · اليوم ${exp.day}`
                              : `Day ${String(exp.day).padStart(2, '0')} Release`}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              isExpanded ? 'rotate-180 text-zinc-300' : ''
                            }`}
                          />
                        </span>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-4 pt-3.5 ps-11 sm:ps-12 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400"
                    >
                      <span className="font-mono-tabular text-zinc-500">
                        {isAr
                          ? `المعرّف: ${exp.id} · مهيأ لـ ${exp.platform}`
                          : `ID: ${exp.id} · Target: ${exp.platform}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <a
                          href={SITE_CONFIG.githubRepoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B0B0F] border border-white/[0.09] text-zinc-300 hover:text-white hover:border-white/[0.2] transition-colors whitespace-nowrap"
                        >
                          <span>{isAr ? 'تابع الإطلاق على GitHub' : 'Watch on GitHub'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onOpenLab('001-black-hole')}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isAr ? 'جرّب التجربة 01 الآن' : 'Try Live Lab 01'}</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Quiet Closing Callout for Daily Releases on GitHub & Channels */}
        <div className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-mono-tabular text-zinc-400 tracking-wide">
              {isAr ? 'إطلاق يومي · مفتوح المصدر' : 'Ongoing Open-Source Releases'}
            </p>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
              {isAr
                ? `تابع الإطلاق اليومي للتجارب (${totalCount}+) على GitHub`
                : 'Follow daily releases and inspect every source file on GitHub'}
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
          className="fixed bottom-5 end-5 z-20 p-2.5 rounded-xl bg-[#0B0B0F]/90 backdrop-blur-md border border-white/[0.12] text-zinc-300 hover:text-white hover:border-white/[0.32] shadow-[0_12px_32px_rgba(0,0,0,0.55)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </main>
  );
};
