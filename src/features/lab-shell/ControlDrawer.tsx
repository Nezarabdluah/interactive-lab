import React, { useId, useState } from 'react';
import {
  Check,
  Flame,
  FlaskConical,
  Play,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button } from '../../design-system/Button';
import { SegmentedControl } from '../../design-system/SegmentedControl';
import {
  BlackHoleCameraPreset,
  BlackHoleParams,
  Language,
  QualityMode,
} from '../../domain/experiments';
import { DEFAULT_BLACK_HOLE_PARAMS } from '../../experiments/blackHole/tourScript';

export type PhysicsDemoId = 'lensing' | 'doppler' | 'dilation' | 'tidal';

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
  onRunPhysicsDemo: (demoId: PhysicsDemoId) => void;
  onSharePreset: () => void;
  onClose: () => void;
}

interface CosmicPreset {
  id: string;
  labelEn: string;
  labelAr: string;
  isLtrTitle?: boolean;
  massLabel: string;
  tagEn: string;
  tagAr: string;
  params: BlackHoleParams;
}

const COSMIC_PRESETS: CosmicPreset[] = [
  {
    id: 'gargantua',
    labelEn: 'Gargantua',
    labelAr: 'غارغانتوا',
    massLabel: '100M M☉',
    tagEn: 'Kerr High-Spin',
    tagAr: 'دوران كير فائق',
    params: DEFAULT_BLACK_HOLE_PARAMS,
  },
  {
    id: 'sgr-a',
    labelEn: 'Sagittarius A*',
    labelAr: 'الرامي A*',
    massLabel: '4.3M M☉',
    tagEn: 'Milky Way Core',
    tagAr: 'قلب درب التبانة',
    params: {
      gravity: 0.78,
      spin: 1.35,
      diskDensity: 0.96,
      lensing: 1.18,
      timeScale: 1.35,
      zoom: 1.18,
      showTrails: true,
      showJets: false,
      showGrid: false,
    },
  },
  {
    id: 'm87',
    labelEn: 'M87*',
    labelAr: 'M87*',
    isLtrTitle: true,
    massLabel: '6.5B M☉',
    tagEn: 'Relativistic Jet',
    tagAr: 'نفاثة نسبية',
    params: {
      gravity: 1.95,
      spin: 1.48,
      diskDensity: 1.38,
      lensing: 1.72,
      timeScale: 1.05,
      zoom: 0.88,
      showTrails: true,
      showJets: true,
      showGrid: false,
    },
  },
  {
    id: 'ton-618',
    labelEn: 'TON 618',
    labelAr: 'TON 618',
    isLtrTitle: true,
    massLabel: '66B M☉',
    tagEn: 'Ultramassive Quasar',
    tagAr: 'كوازار فائق الكتلة',
    params: {
      gravity: 2.45,
      spin: 1.75,
      diskDensity: 1.72,
      lensing: 2.05,
      timeScale: 1.3,
      zoom: 0.76,
      showTrails: true,
      showJets: true,
      showGrid: false,
    },
  },
];

interface PhysicsExperimentCard {
  id: PhysicsDemoId;
  num: string;
  titleEn: string;
  titleAr: string;
  equation: string;
  descEn: string;
  descAr: string;
}

const PHYSICS_EXPERIMENTS: PhysicsExperimentCard[] = [
  {
    id: 'lensing',
    num: '01',
    titleEn: 'Gravitational Lensing (Einstein Ring)',
    titleAr: 'التعديس الجاذبي (حلقة أينشتاين)',
    equation: 'α = 4GM / (c²b)',
    descEn:
      'Extreme curvature bends light from behind the black hole, projecting the hidden far side of the disk above and below the shadow.',
    descAr:
      'انحناء الزمكان الشديد يحني الضوء خلف الثقب الأسود ليعرض الوجه الخلفي للقرص كقوسين مضيئين فوق الظل وتحته.',
  },
  {
    id: 'doppler',
    num: '02',
    titleEn: 'Relativistic Doppler Beaming',
    titleAr: 'التركيز الدوبلري النسبي',
    equation: 'I_obs = D³ · I_emit',
    descEn:
      'Gas racing toward you near light speed shifts brighter and hotter blue-white, while the receding limb dims into deep crimson.',
    descAr:
      'البلازما المقتربة بسرعة قريبة من الضوء تتوهج بسطوع أبيض مزرق، بينما يخفت الجانب المبتعد نحو الأحمر الداكن.',
  },
  {
    id: 'dilation',
    num: '03',
    titleEn: 'Gravitational Time Dilation',
    titleAr: 'تمدد الزمن الجاذبي',
    equation: 'Δt′ = Δt · √(1 − r_s / r)',
    descEn:
      'Diving close to the event horizon slows your local clock dramatically while Earth time races ahead in the Telemetry HUD.',
    descAr:
      'الاقتراب من أفق الحدث يبطئ الزمن المحلي بشدة بينما تتسارع ساعة الأرض أمامك مباشرة في مؤشر القياس.',
  },
  {
    id: 'tidal',
    num: '04',
    titleEn: 'Tidal Disruption & Quasar Jets',
    titleAr: 'التمزّق المدّي ونفاثات الكوازار',
    equation: 'r_t ≈ R_* · (M_BH / M_*)^(1/3)',
    descEn:
      'Drop a Blue Supergiant across the Roche limit to watch tidal spaghettification ignite an impact flare and polar plasma jets.',
    descAr:
      'أسقط عملاقاً أزرق نحو حد روش لمشاهدة تمزّقه إلى شريط بلازما ذهبي يطلق وميضاً ونفاثات قطبية.',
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
  onRunPhysicsDemo,
  onSharePreset,
  onClose,
}) => {
  const isAr = lang === 'ar';
  const [activeTab, setActiveTab] = useState<'controls' | 'physics'>('controls');

  return (
    <aside className="surface-elevated absolute top-16 end-4 sm:end-5 bottom-24 w-[304px] sm:w-[332px] max-w-[calc(100%-2rem)] z-20 rounded-2xl flex flex-col overflow-hidden">
      {/* Drawer Header */}
      <div className="px-4 pt-3 pb-2.5 border-b border-white/[0.08] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-white">
            {activeTab === 'controls'
              ? isAr
                ? 'معاملات المحاكاة'
                : 'Simulation Controls'
              : isAr
                ? 'مختبر الفيزياء الفلكية'
                : 'Astrophysics Lab'}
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

        {/* 2-Tab Switcher: Controls | Physics Lab */}
        <div
          role="tablist"
          aria-label={isAr ? 'أقسام لوحة التحكم' : 'Drawer Sections'}
          className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-[#050507] border border-white/[0.09]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'controls'}
            onClick={() => setActiveTab('controls')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
              activeTab === 'controls'
                ? 'bg-white/[0.14] text-white font-semibold'
                : 'text-zinc-400 hover:text-zinc-100 font-medium'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'التحكم' : 'Controls'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'physics'}
            onClick={() => setActiveTab('physics')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
              activeTab === 'physics'
                ? 'bg-white/[0.14] text-white font-semibold'
                : 'text-zinc-400 hover:text-zinc-100 font-medium'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'مختبر الفيزياء' : 'Physics Lab'}</span>
          </button>
        </div>
      </div>

      {activeTab === 'controls' ? (
        <div className="p-3.5 space-y-4 overflow-y-auto flex-1">
          {/* 4 Real Cosmic Black Hole Presets */}
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-zinc-400">
              {isAr ? 'ثقوب سوداء كونية حقيقية' : 'Cosmic Black Hole Targets'}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {COSMIC_PRESETS.map((preset) => {
                const isActive =
                  Math.abs(params.gravity - preset.params.gravity) < 0.04 &&
                  Math.abs(params.spin - preset.params.spin) < 0.04 &&
                  Math.abs(params.lensing - preset.params.lensing) < 0.04 &&
                  params.showJets === preset.params.showJets;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onApplyPreset(preset.params)}
                    className={`px-2.5 py-2 rounded-xl border text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                      isActive
                        ? 'bg-white/[0.14] border-white/[0.35] text-white'
                        : 'bg-[#121218] border-white/[0.11] text-zinc-200 hover:bg-[#191922] hover:border-white/[0.2]'
                    }`}
                  >
                    <div
                      dir={preset.isLtrTitle ? 'ltr' : undefined}
                      className={`text-xs font-semibold truncate ${
                        preset.isLtrTitle && isAr ? 'text-right' : ''
                      }`}
                    >
                      {isAr ? preset.labelAr : preset.labelEn}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5 truncate">
                      <span dir="ltr" className="font-mono-tabular text-zinc-300">
                        {preset.massLabel}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{isAr ? preset.tagAr : preset.tagEn}</span>
                    </div>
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
              ariaLabel={isAr ? 'جودة الرسوميات' : 'Graphics Quality'}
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
              ? 'S: المقلاع · G: عملاق أزرق · T: المؤشر · B: نجوم · M: صوت · R: إعادة'
              : 'S: Slingshot · G: Supergiant · T: HUD · B: Burst · M: SFX · R: Reset'}
          </p>
        </div>
      ) : (
        <div className="p-3.5 space-y-3 overflow-y-auto flex-1">
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            {isAr
              ? 'اضغط «جرّب الآن» لضبط الكاميرا والفيزياء الحقيقية ومشاهدة كل ظاهرة نسبية مباشرة.'
              : 'Tap “Try Live” to configure the real-time shader and camera to demonstrate each relativistic phenomenon.'}
          </p>

          {PHYSICS_EXPERIMENTS.map((exp) => (
            <article
              key={exp.id}
              className="bg-[#0B0B0F] border border-white/[0.09] rounded-xl p-3 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      dir="ltr"
                      className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-zinc-300 shrink-0"
                    >
                      {exp.num}
                    </span>
                    <h3 className="text-xs font-semibold text-white leading-snug">
                      {isAr ? exp.titleAr : exp.titleEn}
                    </h3>
                  </div>
                </div>
              </div>

              <div
                dir="ltr"
                className="font-mono-tabular text-[11px] text-zinc-100 bg-[#050507] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-center"
              >
                {exp.equation}
              </div>

              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {isAr ? exp.descAr : exp.descEn}
              </p>

              <Button
                variant="primary"
                size="sm"
                className="w-full"
                onClick={() => onRunPhysicsDemo(exp.id)}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? 'جرّب الآن' : 'Try Live'}</span>
              </Button>
            </article>
          ))}
        </div>
      )}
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
        <span dir="ltr" className="font-mono-tabular text-zinc-200">
          {valueDisplay}
        </span>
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
