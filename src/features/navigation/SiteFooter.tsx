import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { Language, RouteView } from '../../domain/experiments';

interface Props {
  lang: Language;
  onNavigate: (view: RouteView) => void;
}

export const SiteFooter: React.FC<Props> = ({ lang, onNavigate }) => {
  const isAr = lang === 'ar';

  return (
    <footer className="mt-auto border-t border-white/[0.08] bg-[#050507]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-500">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-2 font-display font-medium text-zinc-200 tracking-[0.06em]">
            <img
              src={SITE_CONFIG.logo}
              alt=""
              aria-hidden="true"
              className="w-4 h-4 rounded-sm border border-white/[0.12] object-cover"
            />
            {isAr ? SITE_CONFIG.brandAr : SITE_CONFIG.brandEn}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? `بواسطة ${SITE_CONFIG.creatorName}` : `By ${SITE_CONFIG.creatorName}`} (@{SITE_CONFIG.githubUsername})
          </span>
          <span aria-hidden="true">·</span>
          <span>{SITE_CONFIG.license} License</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'التجارب' : 'Experiments'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="text-zinc-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'عن المطور' : 'About'}
          </button>
          {SITE_CONFIG.social.youtubeUrl && (
            <a
              href={SITE_CONFIG.social.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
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
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Facebook</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
          <a
            href={SITE_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
          >
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
};
