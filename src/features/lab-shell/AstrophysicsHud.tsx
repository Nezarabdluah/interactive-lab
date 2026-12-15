import React, { useEffect, useRef, useState } from 'react';
import { Clock, RotateCcw, X } from 'lucide-react';
import { BlackHoleTelemetry, Language } from '../../domain/experiments';

interface Props {
  lang: Language;
  telemetry: BlackHoleTelemetry;
  isPaused: boolean;
  timeScale: number;
  resetToken: number;
  onClose: () => void;
}

function formatRelativisticTime(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  if (safe >= 3600) {
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = Math.floor(safe % 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const AstrophysicsHud: React.FC<Props> = ({
  lang,
  telemetry,
  isPaused,
  timeScale,
  resetToken,
  onClose,
}) => {
  const isAr = lang === 'ar';
  const [clocks, setClocks] = useState({ horizonSec: 0, earthSec: 0 });

  const dilationRef = useRef(telemetry.timeDilationFactor);
  const pausedRef = useRef(isPaused);
  const timeScaleRef = useRef(timeScale);

  dilationRef.current = Math.max(1, telemetry.timeDilationFactor || 1);
  pausedRef.current = isPaused;
  timeScaleRef.current = timeScale;

  // Reset clocks whenever the simulation resets
  useEffect(() => {
    setClocks({ horizonSec: 0, earthSec: 0 });
  }, [resetToken]);

  // Isolated 10 Hz clock ticker (never causes LabStage to re-render)
  useEffect(() => {
    let lastTick = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;
      if (pausedRef.current || document.hidden || dt <= 0) return;

      const simDt = dt * Math.max(0.15, timeScaleRef.current);
      const gamma = dilationRef.current;
      setClocks((prev) => ({
        horizonSec: prev.horizonSec + simDt,
        earthSec: prev.earthSec + simDt * gamma,
      }));
    }, 100);

    return () => window.clearInterval(id);
  }, []);

  const dilation = Math.max(1, telemetry.timeDilationFactor || 1);
  const isHighDilation = dilation >= 3.0;
  const dilationMeterPct = Math.max(
    6,
    Math.min(100, ((dilation - 1) / 11.5) * 100)
  );

  return (
    <section
      aria-label={isAr ? 'القياس الفيزيائي وتمدد الزمن' : 'Astrophysics Telemetry & Time Dilation'}
      className="absolute top-[74px] sm:top-[82px] start-4 sm:start-5 z-10 w-[232px] sm:w-[264px] bg-[#050507]/82 backdrop-blur-md border border-white/[0.11] rounded-xl p-2.5 sm:p-3 shadow-[0_12px_34px_rgba(0,0,0,0.62)] space-y-2.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/[0.08]">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <span
            className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)] shrink-0"
            aria-hidden="true"
          />
          <span className="text-[11px] font-medium text-zinc-200 truncate">
            {isAr ? 'القياس الفيزيائي' : 'Telemetry HUD'}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setClocks({ horizonSec: 0, earthSec: 0 })}
            title={isAr ? 'تصفير الساعتين' : 'Reset Clocks'}
            aria-label={isAr ? 'تصفير الساعتين' : 'Reset Clocks'}
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title={isAr ? 'إخفاء المؤشر (T)' : 'Hide HUD (T)'}
            aria-label={isAr ? 'إخفاء المؤشر' : 'Hide HUD'}
            className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 3-Metric Telemetry Strip */}
      <div className="grid grid-cols-3 gap-1.5">
        <div className="bg-[#0B0B0F]/90 border border-white/[0.07] rounded-lg px-1.5 sm:px-2 py-1.5">
          <div className="text-[10px] text-zinc-400 whitespace-nowrap">
            <span dir="ltr" className="[unicode-bidi:isolate]">Rs</span>
          </div>
          <div dir="ltr" className="font-mono-tabular [unicode-bidi:isolate] text-[11px] sm:text-xs font-semibold text-white whitespace-nowrap">
            {telemetry.schwarzschildKm.toFixed(1)}
            <span className="text-[9px] text-zinc-400 font-normal ms-0.5">km</span>
          </div>
        </div>

        <div className="bg-[#0B0B0F]/90 border border-white/[0.07] rounded-lg px-1.5 sm:px-2 py-1.5">
          <div className="text-[10px] text-zinc-400 whitespace-nowrap">
            <span dir="ltr" className="[unicode-bidi:isolate]">v_max</span>
          </div>
          <div dir="ltr" className="font-mono-tabular [unicode-bidi:isolate] text-[11px] sm:text-xs font-semibold text-white whitespace-nowrap">
            {telemetry.peakVelocityC.toFixed(2)}
            <span className="text-[9px] text-zinc-400 font-normal ms-0.5">c</span>
          </div>
        </div>

        <div className="bg-[#0B0B0F]/90 border border-white/[0.07] rounded-lg px-1.5 sm:px-2 py-1.5">
          <div className="text-[10px] text-zinc-400 whitespace-nowrap">
            {isAr ? 'ابتُلع' : 'Swallowed'}
          </div>
          <div dir="ltr" className="font-mono-tabular [unicode-bidi:isolate] text-[11px] sm:text-xs font-semibold text-white whitespace-nowrap">
            {telemetry.consumedCount}
          </div>
        </div>
      </div>

      {/* Relativistic Time Dilation Dual Clock */}
      <div className="bg-[#0B0B0F]/90 border border-white/[0.08] rounded-lg p-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 whitespace-nowrap">
            <Clock className="w-3 h-3 text-zinc-300 shrink-0" />
            <span>{isAr ? 'تمدد الزمن' : 'Time Dilation'}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border transition-colors whitespace-nowrap ${
              isHighDilation
                ? 'bg-amber-400/15 border-amber-300/35 text-amber-200 font-semibold'
                : 'bg-white/[0.05] border-white/[0.1] text-zinc-200 font-medium'
            }`}
          >
            <bdi dir="ltr" className="font-mono-tabular [unicode-bidi:isolate]">
              {`1s = ${dilation.toFixed(1)}s`}
            </bdi>
            <span>{isAr ? 'أرض' : 'Earth'}</span>
          </span>
        </div>

        <div className="space-y-1 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-zinc-400">
              {isAr ? 'ساعة الأفق' : 'Horizon Clock'}
            </span>
            <span dir="ltr" className="font-mono-tabular text-zinc-200 font-medium">
              {formatRelativisticTime(clocks.horizonSec)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-zinc-300 font-medium">
              {isAr ? 'ساعة الأرض' : 'Earth Clock'}
            </span>
            <span
              dir="ltr"
              className={`font-mono-tabular font-semibold ${
                isHighDilation ? 'text-amber-200' : 'text-white'
              }`}
            >
              {formatRelativisticTime(clocks.earthSec)}
            </span>
          </div>
        </div>

        <div className="h-[2px] w-full bg-white/[0.08] rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-200 ${
              isHighDilation
                ? 'bg-gradient-to-r from-zinc-200 to-amber-300'
                : 'bg-gradient-to-r from-zinc-500 to-white'
            }`}
            style={{ width: `${dilationMeterPct}%` }}
          />
        </div>
      </div>
    </section>
  );
};
