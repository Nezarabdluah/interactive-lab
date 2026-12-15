import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { QorMark } from '../../design-system/QorMark';
import { Language, RouteView } from '../../domain/experiments';

interface Props {
  lang: Language;
  onNavigate: (view: RouteView) => void;
}

export const SiteFooter: React.FC<Props> = ({ lang, onNavigate }) => {
  const isAr = lang === 'ar';

  return (
    <footer className="mt-auto border-t border-white/[0.09] bg-[#050507]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-9 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-2 font-semibold text-white">
            <QorMark className="w-5 h-5 shrink-0" />
            <span dir="ltr" className="brand-wordmark">
              {SITE_CONFIG.brandEn}
            </span>
          </span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span>
            {isAr ? `بواسطة ${SITE_CONFIG.creatorName}` : `By ${SITE_CONFIG.creatorName}`}{' '}
            <span dir="ltr">(@{SITE_CONFIG.githubUsername})</span>
          </span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span dir="ltr">{SITE_CONFIG.license} License</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-sm"
          >
            {isAr ? 'التجارب' : 'Experiments'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-sm"
          >
            {isAr ? 'عن المطور' : 'About'}
          </button>
          {SITE_CONFIG.social.youtubeUrl && (
            <a
              href={SITE_CONFIG.social.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-zinc-300 hover:text-white transition-colors whitespace-nowrap py-1"
            >
              <span>YouTube</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
          {SITE_CONFIG.social.facebookUrl && (
            <a
              href={SITE_CONFIG.social.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-zinc-300 hover:text-white transition-colors whitespace-nowrap py-1"
            >
              <span>Facebook</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-zinc-300 hover:text-white transition-colors whitespace-nowrap py-1"
          >
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
};
