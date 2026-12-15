import React from 'react';
import { ArrowUpRight, Globe } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { Language, RouteView } from '../../domain/experiments';

interface Props {
  lang: Language;
  view: RouteView;
  onNavigate: (view: RouteView) => void;
  onChangeLang: (lang: Language) => void;
}

export const TopNav: React.FC<Props> = ({
  lang,
  view,
  onNavigate,
  onChangeLang,
}) => {
  const isAr = lang === 'ar';

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#050507]/85 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Brand Logo + Wordmark + Season Badge */}
        <button
          type="button"
          onClick={() => onNavigate('gallery')}
          className="flex items-center gap-2 sm:gap-2.5 font-display text-sm sm:text-[17px] font-semibold text-white hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src={SITE_CONFIG.logo}
            alt=""
            aria-hidden="true"
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-md border border-white/10 shrink-0"
          />
          <span>{isAr ? SITE_CONFIG.brandAr : SITE_CONFIG.brandEn}</span>
          <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-amber-400/40 text-[9px] leading-none font-mono-tabular font-medium tracking-widest text-amber-400/90">
            {isAr ? SITE_CONFIG.seasonBadgeAr : SITE_CONFIG.seasonBadgeEn}
          </span>
        </button>

        {/* Zone 2: Scalable Timeless Site Navigation */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="flex items-center gap-3.5 sm:gap-8 text-xs sm:text-sm"
        >
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            aria-current={view === 'gallery' || view === 'lab' ? 'page' : undefined}
            className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
              view === 'gallery' || view === 'lab'
                ? 'text-white font-medium border-white'
                : 'text-zinc-400 hover:text-zinc-100 border-transparent'
            }`}
          >
            {isAr ? 'التجارب' : 'Experiments'}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('about')}
            aria-current={view === 'about' ? 'page' : undefined}
            className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
              view === 'about'
                ? 'text-white font-medium border-white'
                : 'text-zinc-400 hover:text-zinc-100 border-transparent'
            }`}
          >
            {isAr ? 'عن المطور' : 'About'}
          </button>

          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-1.5 inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 border-b border-transparent"
          >
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
          </a>
        </nav>

        {/* Zone 3: Single-Click Globe Language Toggle */}
        <button
          type="button"
          onClick={() => onChangeLang(isAr ? 'en' : 'ar')}
          aria-label={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
          title={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0B0B0F] border border-white/[0.12] hover:border-amber-400/60 hover:text-amber-300 text-zinc-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
          <span>{isAr ? 'EN' : 'العربية'}</span>
        </button>
      </div>
    </header>
  );
};
