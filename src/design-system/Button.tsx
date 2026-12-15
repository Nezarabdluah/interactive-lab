import React from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#FAFAFA] text-[#050507] hover:bg-white border border-transparent font-semibold shadow-[0_1px_0_rgba(255,255,255,0.4)_inset]',
  accent:
    'bg-gradient-to-b from-zinc-100 to-zinc-300 text-[#050507] hover:from-white hover:to-zinc-200 border border-white/40 font-semibold shadow-[0_1px_12px_rgba(255,255,255,0.14)]',
  secondary:
    'bg-[#121218] text-zinc-100 hover:bg-[#191922] border border-white/[0.11] hover:border-white/[0.2] font-medium',
  ghost:
    'bg-transparent text-zinc-300 hover:text-white hover:bg-white/[0.06] border border-transparent font-medium',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-xs sm:text-sm rounded-lg gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-lg gap-2',
  icon: 'p-2.5 rounded-lg',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
    {...rest}
  />
);
