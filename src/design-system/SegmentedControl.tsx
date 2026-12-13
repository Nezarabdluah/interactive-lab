import React from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  value: T;
  options: Array<SegmentOption<T>>;
  onChange: (next: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  accentActive?: boolean;
  prefix?: React.ReactNode;
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'sm',
  accentActive = false,
  prefix,
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center p-0.5 rounded-lg bg-[#0B0B0F] border border-white/[0.1] shrink-0"
    >
      {prefix && (
        <span className="px-1.5 text-zinc-400 inline-flex items-center" aria-hidden="true">
          {prefix}
        </span>
      )}
      {options.map((opt) => {
        const active = opt.value === value;
        const activeClass = accentActive
          ? 'bg-amber-500 text-[#050507] font-semibold'
          : 'bg-white/[0.11] text-white font-medium';
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`${
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs sm:text-sm'
            } rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
              active ? activeClass : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
