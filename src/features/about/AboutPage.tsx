import React from 'react';
import { ArrowUpRight, Github, Play } from 'lucide-react';
import { SITE_CONFIG, VERIFIED_GITHUB_REPOS } from '../../config/site';
import { Button } from '../../design-system/Button';
import { Language } from '../../domain/experiments';

interface Props {
  lang: Language;
  onOpenLab: (experimentId: string) => void;
}

export const AboutPage: React.FC<Props> = ({ lang, onOpenLab }) => {
  const isAr = lang === 'ar';

  return (
    <main
      id="main-content"
      className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-14 sm:space-y-16"
    >
      {/* Editorial Header */}
      <section className="space-y-5">
        <p className="text-xs text-zinc-400 font-medium">
          {isAr ? 'عن QOR والمطور' : 'About QOR'}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.12] text-balance">
          {isAr
            ? 'مختبر مفتوح المصدر للمحاكاة والتجارب البصرية.'
            : 'An open-source observatory for interactive code.'}
        </h1>
        <p className="text-sm sm:text-base text-zinc-300/90 leading-relaxed max-w-2xl">
          {isAr
            ? 'يبني نزار QOR لاستكشاف الفيزياء والفضاء والهندسة والزخرفة الرياضية مباشرة في المتصفح — بكود خفيف ومفتوح المصدر متاح للجميع للتجربة والتعلم.'
            : 'Crafted by Nezar to explore astrophysics, optics, mechanical engineering, and mathematical art directly in the browser — built lightweight and open source so anyone can play, inspect, and learn.'}
        </p>
        <div className="pt-1">
          <Button
            variant="primary"
            size="md"
            onClick={() => onOpenLab('001-black-hole')}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isAr ? 'شغّل التجربة 01 الآن' : 'Launch Live Lab 01'}</span>
          </Button>
        </div>
      </section>

      {/* Bespoke Editorial Brand Showcase */}
      <section className="rounded-2xl overflow-hidden border border-white/[0.14] bg-[#0B0B0F] shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        <div className="relative aspect-[21/9] w-full bg-[#09090D]">
          <img
            src={SITE_CONFIG.assets.brandBanner}
            alt={isAr ? 'QOR — الهوية البصرية للمختبر' : 'QOR Obsidian & Titanium Brand Banner'}
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/[0.12] rounded-2xl" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
          <div className="pointer-events-none absolute bottom-3.5 start-4 px-2.5 py-1 rounded-md bg-[#050507]/80 backdrop-blur-md border border-white/[0.12] text-[10px] font-mono-tabular text-zinc-300">
            <span dir="ltr">QOR · SEASON 01</span>
          </div>
        </div>
      </section>

      {/* Architectural Principles */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 pt-2">
        <div className="surface-card rounded-2xl p-5 space-y-2">
          <div className="font-mono-tabular text-xs font-semibold text-zinc-300">01</div>
          <h2 className="text-sm font-semibold text-white">
            {isAr ? 'مفتوح المصدر بالكامل' : 'Open Source by Default'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            {isAr
              ? 'كل تجربة منشورة تأتي بكودها الكامل على GitHub برخصة MIT للتعلم وإعادة البناء.'
              : 'Every published experiment ships with clean source code on GitHub under the MIT license.'}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-2">
          <div className="font-mono-tabular text-xs font-semibold text-zinc-300">02</div>
          <h2 className="text-sm font-semibold text-white">
            {isAr ? 'خفيف على كل الأجهزة' : 'Engineered for Speed'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            {isAr
              ? 'تجارب بالكود بدون مكتبات ضخمة مع تكيّف تلقائي للجودة لتعمل بسلاسة على الجوال والكمبيوتر.'
              : 'Procedural rendering with adaptive performance scaling so simulations run smoothly on phones and laptops.'}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5 space-y-2">
          <div className="font-mono-tabular text-xs font-semibold text-zinc-300">03</div>
          <h2 className="text-sm font-semibold text-white">
            {isAr ? 'تفاعل واستكشاف فوري' : 'Guided & Controllable'}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            {isAr
              ? 'شغّل جولة «استكشف كل شيء» لمشاهدة قدرات التجربة ثم المس الشاشة في أي لحظة لتستلم التحكم.'
              : 'Watch each simulation unfold in Auto-Explore mode, then touch the canvas anytime for instant manual control.'}
          </p>
        </div>
      </section>

      {/* Verified Open-Source Projects on GitHub (@Nezarabdluah) */}
      <section className="pt-6 border-t border-white/[0.08] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p dir="ltr" className="text-xs font-mono-tabular text-zinc-400 inline-block">
              github.com/{SITE_CONFIG.githubUsername}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              {isAr ? 'مشاريع أخرى مفتوحة المصدر على GitHub' : 'More Open-Source Work on GitHub'}
            </h2>
          </div>

          <a
            href={SITE_CONFIG.githubProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FAFAFA] text-[#050507] font-semibold text-xs sm:text-sm hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <Github className="w-4 h-4" />
            <span>{isAr ? 'كل المستودعات' : 'All Repositories'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {VERIFIED_GITHUB_REPOS.map((repo) => (
            <a
              key={repo.name}
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group py-5 px-3 -mx-3 rounded-xl hover:bg-white/[0.03] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span dir="ltr" className="font-display text-base font-semibold text-white group-hover:text-zinc-200 transition-colors">
                    {repo.name}
                  </span>
                  <span dir="ltr" className="text-xs font-mono-tabular text-zinc-400">
                    {repo.language}
                    {repo.stars ? ` · ${repo.stars} ★` : ''}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-2xl">
                  {isAr ? repo.summaryAr : repo.summaryEn}
                </p>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 group-hover:text-white transition-colors whitespace-nowrap shrink-0">
                <span>{isAr ? 'عرض الكود' : 'View Repo'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
};
