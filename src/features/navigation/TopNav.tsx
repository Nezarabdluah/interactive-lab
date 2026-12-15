import React from 'react';
import { ArrowUpRight, Globe } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { QorMark } from '../../design-system/QorMark';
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
    <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#050507]/85 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-15 flex items-center justify-between gap-2.5 sm:gap-8">
        {/* Zone 1: Crisp Vector Titanium Brand Mark + Wordmark + Season Pill */}
        <button
          type="button"
          onClick={() => onNavigate('gallery')}
          className="group flex items-center gap-2 sm:gap-2.5 text-sm sm:text-[17px] font-semibold text-white hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <QorMark className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 transition-transform duration-200 group-hover:scale-105" />
          <span dir="ltr" className="brand-wordmark font-bold">
            {SITE_CONFIG.brandEn}
          </span>
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border border-white/[0.16] bg-white/[0.04] text-[10px] leading-none brand-pill font-medium text-zinc-300">
            {isAr ? SITE_CONFIG.seasonBadgeAr : SITE_CONFIG.seasonBadgeEn}
          </span>
        </button>

        {/* Zone 2: Clean Site Navigation */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="flex items-center gap-3 sm:gap-7 text-xs sm:text-sm"
        >
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            aria-current={view === 'gallery' || view === 'lab' ? 'page' : undefined}
            className={`min-h-[36px] inline-flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-t-sm ${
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
            className={`min-h-[36px] inline-flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-t-sm ${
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
            className="min-h-[36px] inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-sm"
          >
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
          </a>

          {SITE_CONFIG.social.youtubeUrl && (
            <a
              href={SITE_CONFIG.social.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex min-h-[36px] items-center gap-1 text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-sm"
            >
              <span>YouTube</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-75" />
            </a>
          )}
        </nav>

        {/* Zone 3: Single-Click Globe Language Toggle */}
        <button
          type="button"
          onClick={() => onChangeLang(isAr ? 'en' : 'ar')}
          aria-label={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
          title={isAr ? 'Switch to English' : 'التبديل إلى العربية'}
          className="inline-flex items-center gap-1.5 sm:gap-2 min-h-[36px] px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-[#0E0E14] border border-white/[0.15] hover:border-white/[0.34] hover:text-white text-zinc-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-zinc-300 shrink-0" />
          <span>{isAr ? 'EN' : 'العربية'}</span>
        </button>
      </div>
    </header>
  );
};
