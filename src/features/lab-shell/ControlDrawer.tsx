import React, { useId } from 'react';
import { Check, Flame, Share2, X } from 'lucide-react';
import { Button } from '../../design-system/Button';
import { SegmentedControl } from '../../design-system/SegmentedControl';
import {
  BlackHoleCameraPreset,
  BlackHoleParams,
  Language,
  QualityMode,
} from '../../domain/experiments';
import { DEFAULT_BLACK_HOLE_PARAMS } from '../../experiments/blackHole/tourScript';

interface Props {
  lang: Language;
  params: BlackHoleParams;
  qualityMode: QualityMode;
  copiedPreset: boolean;
  onUpdateParam: <K extends keyof BlackHoleParams>(
    key: K,
    value: BlackHoleParams[K]
  ) => void;
  onApplyPreset: (preset: BlackHoleParams) => void;
  onCameraPreset: (preset: BlackHoleCameraPreset) => void;
  onChangeQuality: (mode: QualityMode) => void;
  onSpawnBinary: () => void;
  onSharePreset: () => void;
  onClose: () => void;
}

const PRESETS: Array<{ labelEn: string; labelAr: string; params: BlackHoleParams }> = [
  {
    labelEn: 'Gargantua',
    labelAr: 'غارغانتوا 3D',
    params: DEFAULT_BLACK_HOLE_PARAMS,
  },
  {
    labelEn: 'Quasar Storm',
    labelAr: 'عاصفة كوازار',
    params: {
      gravity: 2.1,
      spin: 1.72,
      diskDensity: 1.55,
      lensing: 1.85,
      timeScale: 1.45,
      zoom: 0.92,
      showTrails: true,
      showJets: true,
      showGrid: false,
    },
  },
  {
    labelEn: 'Spacetime Well',
    labelAr: 'قمع الزمكان',
    params: {
      gravity: 1.75,
      spin: 1.05,
      diskDensity: 1.12,
      lensing: 1.7,
      timeScale: 0.85,
      zoom: 0.96,
      showTrails: true,
      showJets: false,
      showGrid: true,
    },
  },
  {
    labelEn: 'Extreme Lens',
    labelAr: 'عدسة قصوى',
    params: {
      gravity: 2.35,
      spin: 1.25,
      diskDensity: 1.35,
      lensing: 2.2,
      timeScale: 0.95,
      zoom: 1.35,
      showTrails: true,
      showJets: false,
      showGrid: false,
    },
  },
];

export const ControlDrawer: React.FC<Props> = ({
  lang,
  params,
  qualityMode,
  copiedPreset,
  onUpdateParam,
  onApplyPreset,
  onCameraPreset,
  onChangeQuality,
  onSpawnBinary,
  onSharePreset,
  onClose,
}) => {
  const isAr = lang === 'ar';

  return (
    <aside className="surface-elevated absolute top-16 end-4 sm:end-5 bottom-24 w-[300px] sm:w-[320px] max-w-[calc(100%-2rem)] z-20 rounded-2xl flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <h2 className="text-xs font-semibold text-white">
          {isAr ? 'معاملات المحاكاة' : 'Simulation Controls'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          aria-label={isAr ? 'إغلاق' : 'Close controls'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-4 overflow-y-auto flex-1">
        {/* Mood Presets */}
        <div className="space-y-2">
          <span className="text-[11px] font-medium text-zinc-400">
            {isAr ? 'مشاهد جاهزة' : 'Presets'}
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((preset) => {
              const isActive =
                Math.abs(params.gravity - preset.params.gravity) < 0.03 &&
                Math.abs(params.spin - preset.params.spin) < 0.03 &&
                Math.abs(params.lensing - preset.params.lensing) < 0.03 &&
                params.showJets === preset.params.showJets &&
                params.showGrid === preset.params.showGrid;
              return (
                <button
                  key={preset.labelEn}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onApplyPreset(preset.params)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    isActive
                      ? 'bg-white/[0.14] border-white/[0.35] text-white font-semibold'
                      : 'bg-[#121218] border-white/[0.11] text-zinc-200 hover:bg-[#191922] hover:border-white/[0.2] font-medium'
                  }`}
                >
                  {isAr ? preset.labelAr : preset.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Camera Angles */}
        <div className="space-y-2">
          <span className="text-[11px] font-medium text-zinc-400">
            {isAr ? 'زوايا الكاميرا 3D' : '3D Camera Angles'}
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'equatorial', en: 'Equatorial', ar: 'استوائي' },
                { id: 'polar', en: 'Polar Dive', ar: 'قطبي' },
                { id: 'horizon', en: 'Horizon', ar: 'الأفق' },
              ] as const
            ).map((cam) => (
              <Button
                key={cam.id}
                variant="secondary"
                size="sm"
                onClick={() => onCameraPreset(cam.id)}
              >
                {isAr ? cam.ar : cam.en}
              </Button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-3">
          <SliderRow
            label={isAr ? 'الجاذبية' : 'Gravity Mass'}
            valueDisplay={`${params.gravity.toFixed(2)} M☉`}
            min={0.4}
            max={2.6}
            step={0.05}
            value={params.gravity}
            onChange={(v) => onUpdateParam('gravity', v)}
          />
          <SliderRow
            label={isAr ? 'سرعة الدوران' : 'Spin Rate'}
            valueDisplay={`${params.spin.toFixed(2)} c`}
            min={0.1}
            max={1.8}
            step={0.05}
            value={params.spin}
            onChange={(v) => onUpdateParam('spin', v)}
          />
          <SliderRow
            label={isAr ? 'انحناء الضوء' : 'Light Lensing'}
            valueDisplay={`${params.lensing.toFixed(2)}x`}
            min={0.3}
            max={2.2}
            step={0.05}
            value={params.lensing}
            onChange={(v) => onUpdateParam('lensing', v)}
          />
          <SliderRow
            label={isAr ? 'سطوع القرص' : 'Disk Luminosity'}
            valueDisplay={`${Math.round(params.diskDensity * 100)}%`}
            min={0.4}
            max={1.8}
            step={0.05}
            value={params.diskDensity}
            onChange={(v) => onUpdateParam('diskDensity', v)}
          />
          <SliderRow
            label={isAr ? 'سرعة الزمن' : 'Time Speed'}
            valueDisplay={`${params.timeScale.toFixed(2)}x`}
            min={0.15}
            max={2.4}
            step={0.05}
            value={params.timeScale}
            onChange={(v) => onUpdateParam('timeScale', v)}
          />
          <SliderRow
            label={isAr ? 'التقريب' : 'Camera Zoom'}
            valueDisplay={`${params.zoom.toFixed(2)}x`}
            min={0.65}
            max={2.1}
            step={0.05}
            value={params.zoom}
            onChange={(v) => onUpdateParam('zoom', v)}
          />
        </div>

        {/* Visual Toggles */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={params.showTrails}
            onClick={() => onUpdateParam('showTrails', !params.showTrails)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              params.showTrails
                ? 'bg-white/[0.12] border-white/[0.32] text-white'
                : 'bg-[#0B0B0F] border-white/[0.08] text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {isAr ? 'مسارات 3D' : '3D Trails'}
          </button>
          <button
            type="button"
            aria-pressed={params.showJets}
            onClick={() => onUpdateParam('showJets', !params.showJets)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              params.showJets
                ? 'bg-white/[0.12] border-white/[0.32] text-white'
                : 'bg-[#0B0B0F] border-white/[0.08] text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {isAr ? 'النفاثات القطبية' : 'Polar Jets'}
          </button>
          <button
            type="button"
            aria-pressed={params.showGrid}
            onClick={() => onUpdateParam('showGrid', !params.showGrid)}
            className={`col-span-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              params.showGrid
                ? 'bg-white/[0.12] border-white/[0.32] text-white'
                : 'bg-[#0B0B0F] border-white/[0.08] text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {isAr ? 'شبكة انحناء الزمكان 3D' : '3D Spacetime Curvature Grid'}
          </button>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" size="sm" onClick={onSpawnBinary}>
            <Flame className="w-3.5 h-3.5" />
            <span>{isAr ? 'مدار مزدوج' : 'Binary Orbit'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={onSharePreset}>
            {copiedPreset ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Share2 className="w-3.5 h-3.5" />
            )}
            <span>
              {copiedPreset
                ? isAr
                  ? 'تم النسخ'
                  : 'Copied'
                : isAr
                  ? 'نسخ الرابط'
                  : 'Share Link'}
            </span>
          </Button>
        </div>

        {/* Graphics Quality */}
        <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
          <span className="text-xs text-zinc-400">
            {isAr ? 'الجودة' : 'Quality'}
          </span>
          <SegmentedControl
            value={qualityMode}
            onChange={onChangeQuality}
            ariaLabel="Graphics Quality"
            options={[
              { value: 'auto', label: isAr ? 'تلقائي' : 'Auto' },
              { value: 'mobile', label: isAr ? 'خفيف' : 'Lite' },
              { value: 'desktop', label: isAr ? 'عالي' : 'High' },
            ]}
          />
        </div>

        {/* Quiet Gesture & Shortcut Hint */}
        <p className="pt-2 border-t border-white/[0.06] text-[11px] text-zinc-500 font-mono-tabular leading-relaxed">
          {isAr
            ? 'B: دفعة نجوم · M: الصوت · R: إعادة · F: ملء الشاشة'
            : 'B: Star burst · M: Audio · R: Reset · F: Fullscreen'}
        </p>
      </div>
    </aside>
  );
};

interface SliderRowProps {
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
}) => {
  const sliderId = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={sliderId} className="text-zinc-300 font-medium">
          {label}
        </label>
        <span className="font-mono-tabular text-zinc-200">{valueDisplay}</span>
      </div>
      <input
        id={sliderId}
        type="range"
        className="lab-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
};
