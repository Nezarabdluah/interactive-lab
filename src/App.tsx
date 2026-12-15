import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ALL_EXPERIMENTS,
  Language,
  RouteView,
} from './domain/experiments';
import { ExhibitionGallery } from './features/gallery/ExhibitionGallery';
import { SiteFooter } from './features/navigation/SiteFooter';
import { TopNav } from './features/navigation/TopNav';
import { SITE_CONFIG } from './config/site';

const AboutPage = lazy(() =>
  import('./features/about/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const LabStage = lazy(() =>
  import('./features/lab-shell/LabStage').then((m) => ({ default: m.LabStage }))
);
const HtmlExperimentStage = lazy(() =>
  import('./features/lab-shell/HtmlExperimentStage').then((m) => ({
    default: m.HtmlExperimentStage,
  }))
);
const ScheduledLabStage = lazy(() =>
  import('./features/lab-shell/ScheduledLabStage').then((m) => ({
    default: m.ScheduledLabStage,
  }))
);

function getInitialLang(): Language {
  if (typeof window === 'undefined') return 'en';
  const urlLang = new URLSearchParams(window.location.search).get('lang');
  if (urlLang === 'ar' || urlLang === 'en') return urlLang;
  const saved = window.localStorage.getItem('interactive_lab_lang');
  if (saved === 'ar' || saved === 'en') return saved;
  return /^ar\b/i.test(window.navigator.language || '') ? 'ar' : 'en';
}

function isPreviewVaultAuthorized(): boolean {
  if (typeof document === 'undefined') return false;
  return (
    document
      .querySelector('meta[name="qor-preview-authorized"]')
      ?.getAttribute('content') === '1'
  );
}

function getInitialCreatorMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('studio') === '1';
}

interface RouteResolution {
  view: RouteView;
  experimentId: string;
  notice?: { en: string; ar: string };
}

function resolveRouteFromLocation(): RouteResolution {
  if (typeof window === 'undefined') {
    return { view: 'gallery', experimentId: '001-black-hole' };
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  const pathLabMatch = /^\/lab\/([a-z0-9-]+)$/i.exec(pathname);
  const requestedLabId = pathLabMatch?.[1] || params.get('lab');

  if (requestedLabId) {
    const found = ALL_EXPERIMENTS.find((exp) => exp.id === requestedLabId);
    if (found && (found.status === 'live' || found.status === 'scheduled')) {
      return { view: 'lab', experimentId: found.id };
    }
  }

  if (pathname === '/about') {
    return { view: 'about', experimentId: '001-black-hole' };
  }

  // Deep-link parameter shortcut for Lab 01 (?g=&s=&l=&z=...) — root path only,
  // so `/about?g=1` still resolves to the About page instead of the lab.
  if (
    pathname === '/' &&
    (params.has('g') || params.has('s') || params.has('l'))
  ) {
    return { view: 'lab', experimentId: '001-black-hole' };
  }

  // Normalize unknown URLs cleanly back to root gallery
  if (pathname !== '/') {
    try {
      window.history.replaceState({}, '', '/');
    } catch {
      // Ignore history API restrictions
    }
  }

  return { view: 'gallery', experimentId: '001-black-hole' };
}

function syncBrowserUrl(view: RouteView, experimentId: string) {
  if (typeof window === 'undefined') return;
  try {
    const nextPath =
      view === 'about'
        ? '/about'
        : view === 'lab'
          ? `/lab/${experimentId}`
          : '/';
    const current = window.location.pathname.replace(/\/+$/, '') || '/';
    if (current !== nextPath) {
      const studioSuffix =
        new URLSearchParams(window.location.search).get('studio') === '1'
          ? '?studio=1'
          : '';
      window.history.pushState({}, '', `${nextPath}${studioSuffix}`);
    }
  } catch {
    // Ignore history API restrictions in embedded preview frames
  }
}

export default function App() {
  const initialRoute = useMemo(() => resolveRouteFromLocation(), []);
  const [lang, setLang] = useState<Language>(getInitialLang);
  const [view, setView] = useState<RouteView>(initialRoute.view);
  const [activeExperimentId, setActiveExperimentId] = useState<string>(
    initialRoute.experimentId
  );
  const [routeNotice, setRouteNotice] = useState<{ en: string; ar: string } | null>(
    initialRoute.notice ?? null
  );
  const [localHtmlPreview, setLocalHtmlPreview] = useState<{
    name: string;
    htmlContent: string;
  } | null>(null);
  const [cinemaMode, setCinemaMode] = useState(false);

  // Hidden capture & local preview mode (Shift + S or ?studio=1)
  const [creatorMode, setCreatorMode] = useState<boolean>(getInitialCreatorMode);
  const previewAuthorized = useMemo(() => isPreviewVaultAuthorized(), []);

  const isAr = lang === 'ar';

  const activeExperiment = useMemo(
    () => ALL_EXPERIMENTS.find((e) => e.id === activeExperimentId),
    [activeExperimentId]
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    window.localStorage.setItem('interactive_lab_lang', lang);
  }, [lang, isAr]);

  useEffect(() => {
    const brand = isAr ? SITE_CONFIG.brandAr : SITE_CONFIG.brandEn;
    let nextDesc = isAr
      ? 'مختبر مفتوح المصدر لمحاكاة الفيزياء والفضاء والهندسة والفن الرياضي مباشرة في المتصفح.'
      : 'A curated open-source laboratory of real-time physics, astrophysics, engineering, and generative web simulations.';

    if (view === 'about') {
      document.title = isAr ? `عن المطور — ${brand}` : `About — ${brand}`;
      nextDesc = isAr
        ? 'تعرّف على QOR والمشاريع المفتوحة المصدر لنزار على GitHub.'
        : 'About QOR and open-source software crafted by Nezar on GitHub.';
    } else if (view === 'lab' && activeExperiment) {
      const expTitle = isAr ? activeExperiment.titleAr : activeExperiment.titleEn;
      document.title = `${expTitle} — ${brand}`;
      nextDesc = isAr ? activeExperiment.summaryAr : activeExperiment.summaryEn;
    } else {
      document.title = isAr
        ? `${brand} — تجارب ويب تفاعلية مفتوحة المصدر`
        : `${brand} — Open-Source Web Experiments`;
    }

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', nextDesc);
    }
  }, [view, activeExperiment, isAr]);

  useEffect(() => {
    const onPopState = () => {
      const resolved = resolveRouteFromLocation();
      setCinemaMode(false);
      setLocalHtmlPreview(null);
      setActiveExperimentId(resolved.experimentId);
      setView(resolved.view);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.shiftKey && (e.key === 'S' || e.key === 's')) {
        e.preventDefault();
        setCreatorMode((prev) => {
          const next = !prev;
          if (!next) {
            setCinemaMode(false);
            setLocalHtmlPreview(null);
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = useCallback(
    (next: RouteView, targetExpId?: string) => {
      const nextExpId = targetExpId ?? activeExperimentId;
      setCinemaMode(false);
      if (next !== 'lab') setLocalHtmlPreview(null);
      setView(next);
      syncBrowserUrl(next, nextExpId);
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [activeExperimentId]
  );

  const openExperiment = useCallback(
    (experimentId: string) => {
      setLocalHtmlPreview(null);
      setActiveExperimentId(experimentId);
      navigate('lab', experimentId);
    },
    [navigate]
  );

  const handleLoadLocalHtml = (name: string, htmlContent: string) => {
    setLocalHtmlPreview({ name, htmlContent });
    setView('lab');
  };

  const exitCreator = () => {
    setCreatorMode(false);
    setCinemaMode(false);
    setLocalHtmlPreview(null);
  };

  const isScheduledLocked =
    !localHtmlPreview &&
    activeExperiment?.status === 'scheduled' &&
    !previewAuthorized;

  const previewDraftPath =
    !localHtmlPreview &&
    activeExperiment?.status === 'scheduled' &&
    previewAuthorized
      ? `/preview-drafts/${activeExperiment.id}`
      : undefined;

  const useHtmlStage =
    Boolean(localHtmlPreview) ||
    Boolean(activeExperiment?.htmlPath) ||
    Boolean(previewDraftPath);

  return (
    <div className="min-h-screen flex flex-col bg-[#050507] text-[#FAFAFA]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-white focus:text-[#050507] focus:text-xs focus:font-semibold"
      >
        {isAr ? 'الانتقال مباشرة إلى المحتوى' : 'Skip to content'}
      </a>

      {!cinemaMode && (
        <TopNav
          lang={lang}
          view={view}
          onNavigate={navigate}
          onChangeLang={setLang}
        />
      )}

      {view === 'gallery' && (
        <ExhibitionGallery
          lang={lang}
          routeNotice={routeNotice}
          onDismissNotice={() => setRouteNotice(null)}
          onOpenLab={openExperiment}
        />
      )}

      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center bg-[#050507] text-xs font-mono-tabular text-zinc-500">
            {isAr ? 'جارٍ تحميل QOR...' : 'Loading simulation...'}
          </div>
        }
      >
        {view === 'lab' &&
          (isScheduledLocked && activeExperiment ? (
            <ScheduledLabStage
              lang={lang}
              experiment={activeExperiment}
              onBack={() => navigate('gallery')}
              onOpenLab={openExperiment}
            />
          ) : useHtmlStage ? (
            <HtmlExperimentStage
              lang={lang}
              experiment={activeExperiment}
              previewDraftPath={previewDraftPath}
              localPreview={localHtmlPreview}
              cinemaMode={cinemaMode}
              creatorMode={creatorMode}
              onBack={() => navigate('gallery')}
              onSelectExperiment={openExperiment}
              onLoadLocalHtml={handleLoadLocalHtml}
              onToggleCinema={setCinemaMode}
              onExitCreatorMode={exitCreator}
            />
          ) : (
            <LabStage
              lang={lang}
              cinemaMode={cinemaMode}
              creatorMode={creatorMode}
              onBackToGallery={() => navigate('gallery')}
              onSelectExperiment={openExperiment}
              onToggleCinema={setCinemaMode}
              onLoadLocalHtml={handleLoadLocalHtml}
              onExitCreatorMode={exitCreator}
            />
          ))}

        {view === 'about' && (
          <AboutPage lang={lang} onOpenLab={openExperiment} />
        )}
      </Suspense>

      {!cinemaMode && view !== 'lab' && (
        <SiteFooter lang={lang} onNavigate={navigate} />
      )}
    </div>
  );
}
