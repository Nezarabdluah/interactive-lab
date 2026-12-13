import React, { useRef } from 'react';
import {
  Camera,
  EyeOff,
  FolderOpen,
  Square,
  Video,
  X,
} from 'lucide-react';
import { Button } from '../../design-system/Button';
import { SegmentedControl } from '../../design-system/SegmentedControl';
import {
  AspectFrame,
  BlackHoleTelemetry,
  Language,
} from '../../domain/experiments';

interface Props {
  lang: Language;
  telemetry: BlackHoleTelemetry;
  aspectFrame: AspectFrame;
  isRecording: boolean;
  recordingSec: number;
  onChangeAspect: (frame: AspectFrame) => void;
  onToggleRecord: () => void;
  onScreenshot: () => void;
  onEnterCinema: () => void;
  onLoadLocalHtml: (name: string, content: string) => void;
  onExit: () => void;
}

export const CreatorBar: React.FC<Props> = ({
  lang,
  telemetry,
  aspectFrame,
  isRecording,
  recordingSec,
  onChangeAspect,
  onToggleRecord,
  onScreenshot,
  onEnterCinema,
  onLoadLocalHtml,
  onExit,
}) => {
  const isAr = lang === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onLoadLocalHtml(file.name, text);
    e.target.value = '';
  };

  return (
    <div className="z-20 border-b border-amber-500/20 bg-[#0B0B0F]/95 backdrop-blur-md px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="font-semibold text-amber-400">
          {isAr ? 'وضع المبدع (خاص)' : 'Creator Studio'}
        </span>
        <span className="text-zinc-600" aria-hidden="true">·</span>
        <span className="font-mono-tabular text-zinc-400">
          {telemetry.fps} FPS · {telemetry.activeParticles.toLocaleString()} pts
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".html,text/html"
          className="hidden"
          onChange={handleFileChange}
        />

        <Button
          variant="secondary"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
          <span>{isAr ? 'جرّب ملف HTML محلي' : 'Test Local .html'}</span>
        </Button>

        <SegmentedControl
          value={aspectFrame}
          onChange={onChangeAspect}
          ariaLabel="Aspect Frame"
          options={[
            { value: 'full', label: 'Full' },
            { value: '16:9', label: '16:9' },
            { value: '9:16', label: '9:16' },
          ]}
        />

        <Button
          variant={isRecording ? 'accent' : 'secondary'}
          size="sm"
          onClick={onToggleRecord}
        >
          {isRecording ? <Square className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
          <span>
            {isRecording
              ? `${isAr ? 'إيقاف' : 'Stop'} (${recordingSec}s)`
              : isAr
                ? 'تسجيل'
                : 'Record'}
          </span>
        </Button>

        <Button variant="secondary" size="sm" onClick={onScreenshot}>
          <Camera className="w-3.5 h-3.5" />
          <span>PNG</span>
        </Button>

        <Button variant="secondary" size="sm" onClick={onEnterCinema}>
          <EyeOff className="w-3.5 h-3.5" />
          <span>{isAr ? 'تصوير نظيف (H)' : 'Cinema (H)'}</span>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onExit}
          aria-label="Exit Creator Studio"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
