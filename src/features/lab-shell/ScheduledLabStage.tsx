import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock, Play } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { Button } from '../../design-system/Button';
import {
  ALL_EXPERIMENTS,
  ExperimentRecord,
  Language,
} from '../../domain/experiments';

interface Props {
  lang: Language;
  experiment: ExperimentRecord;
  onBack: () => void;
  onOpenLab: (experimentId: string) => void;
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return days > 0 ? `${days}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

export const ScheduledLabStage: React.FC<Props> = ({
  lang,
  experiment,
  onBack,
  onOpenLab,
}) => {
  const isAr = lang === 'ar';
  const [nowMs, setNowMs] = useState(() => Date.now());

  const releaseTs = experiment.releaseAt ? Date.parse(experiment.releaseAt) : NaN;
  const hasFutureCountdown = Number.isFinite(releaseTs) && releaseTs > nowMs;

  useEffect(() => {
    if (!Number.isFinite(releaseTs)) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [releaseTs]);

  const latestLive =
    [...ALL_EXPERIMENTS]
      .filter((e) => e.status === 'live')
      .sort((a, b) => b.day - a.day)[0] ?? ALL_EXPERIMENTS[0];

  const dayLabel = String(experiment.day).padStart(2, '0');

  return (
    <main
      id="main-content"
      className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16 bg-[#050507]"
    >
      <div className="surface-card max-w-2xl w-full rounded-2xl overflow-hidden border border-white/[0.11] shadow-[0_28px_90px_rgba(0,0,0,0.75)]">
        <div className="relative h-36 sm:h-44 w-full bg-[#050507] overflow-hidden border-b border-white/[0.08]">
          <img
            src={experiment.cover || SITE_CONFIG.assets.brandCard}
            alt={isAr ? experiment.titleAr : experiment.titleEn}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/45 to-transparent" />
          <div className="absolute top-4 start-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#050507]/85 backdrop-blur-md border border-white/[0.12] text-xs text-zinc-200 hover:text-white hover:border-white/[0.25] transition-colors cursor-pointer"
            >
              {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{isAr ? 'كل التجارب' : 'All Experiments'}</span>
            </button>
          </div>
          <div className="absolute bottom-4 start-5 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#050507]/85 border border-white/[0.14] text-[11px] font-mono-tabular text-zinc-300">
            <Clock className="w-3.5 h-3.5 text-zinc-300" />
            <span>
              {isAr ? `اليوم ${dayLabel} · قريباً` : `DAY ${dayLabel} · SCHEDULED`}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {isAr ? experiment.titleAr : experiment.titleEn}
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {isAr ? experiment.summaryAr : experiment.summaryEn}
            </p>
          </div>

          {hasFutureCountdown ? (
            <div className="rounded-xl bg-[#050507] border border-white/[0.09] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs text-zinc-400">
                {isAr ? 'الوقت المتبقي للإطلاق' : 'Unlocks in'}
              </span>
              <span className="font-mono-tabular text-xl sm:text-2xl font-semibold text-white tracking-wider">
                {formatCountdown(releaseTs - nowMs)}
              </span>
            </div>
          ) : (
            <div className="rounded-xl bg-[#050507] border border-white/[0.09] px-5 py-3.5 text-xs sm:text-sm text-zinc-300">
              {isAr
                ? `هذه التجربة مجدولة للإطلاق في اليوم ${experiment.day} ضمن الموسم 01 من QOR — جرّب أحدث محاكاة متاحة الآن ريثما يُفتح المختبر.`
                : `Scheduled for Day ${dayLabel} of QOR Season 01 — explore our latest live simulation below while this lab unlocks.`}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {latestLive && (
              <Button
                variant="primary"
                size="md"
                onClick={() => onOpenLab(latestLive.id)}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {isAr
                    ? `جرّب: ${latestLive.titleAr}`
                    : `Try Live: ${latestLive.titleEn}`}
                </span>
              </Button>
            )}

            <a
              href={SITE_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#121218] border border-white/[0.12] text-xs sm:text-sm font-medium text-zinc-200 hover:text-white hover:border-white/[0.24] transition-colors"
            >
              <span>{isAr ? 'تابع الإطلاق على GitHub' : 'Watch on GitHub'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </main>
  );
};
