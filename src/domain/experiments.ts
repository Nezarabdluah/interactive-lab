import catalogData from './experiments.catalog.json';

export type Language = 'en' | 'ar';

export type RouteView = 'gallery' | 'lab' | 'about';

export type ExperimentTrack =
  | 'all'
  | 'space'
  | 'physics'
  | 'engineering'
  | 'art-math'
  | 'games';

export type PlatformTier = 'Cross-Platform' | 'Mobile First' | 'Desktop 3D';

export type QualityMode = 'auto' | 'mobile' | 'desktop';

export type AspectFrame = 'full' | '16:9' | '9:16';

export interface ExperimentRecord {
  id: string;
  day: number;
  season?: number;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  track: Exclude<ExperimentTrack, 'all'>;
  platform: PlatformTier;
  status: 'live' | 'scheduled';
  htmlPath?: string;
  /** Optional custom cover thumbnail path under /covers/<id>.jpg for gallery & OG cards */
  cover?: string;
  /** Optional YouTube/Facebook showcase video URL linked back from the lab stage */
  videoUrl?: string;
  /** Optional ISO-8601 scheduled unlock timestamp (e.g. "2026-12-20T15:00:00Z") */
  releaseAt?: string;
}

export type BlackHoleCameraPreset = 'equatorial' | 'polar' | 'horizon';

export type BlackHoleInteractionMode = 'orbit' | 'slingshot';

export interface BlackHoleParams {
  gravity: number;
  spin: number;
  diskDensity: number;
  lensing: number;
  timeScale: number;
  zoom: number;
  showTrails: boolean;
  showJets: boolean;
  showGrid: boolean;
}

export interface BlackHoleTelemetry {
  fps: number;
  activeParticles: number;
  consumedCount: number;
  schwarzschildKm: number;
  peakVelocityC: number;
  cameraDistance: number;
  timeDilationFactor: number;
  resolvedQuality: 'mobile' | 'desktop';
  pointerCoords: { x: number; y: number } | null;
}

export interface TourAct {
  id: number;
  startSec: number;
  endSec: number;
  titleEn: string;
  titleAr: string;
  captionEn: string;
  captionAr: string;
  targetParams: Partial<BlackHoleParams>;
  triggerEvent?: 'burst' | 'binary' | 'jet';
}

export const TRACK_OPTIONS: Array<{
  value: ExperimentTrack;
  labelEn: string;
  labelAr: string;
}> = [
  { value: 'all', labelEn: 'All', labelAr: 'الكل' },
  { value: 'space', labelEn: 'Space & Earth', labelAr: 'الفضاء والأرض' },
  { value: 'physics', labelEn: 'Physics & Optics', labelAr: 'الفيزياء والبصريات' },
  { value: 'engineering', labelEn: 'Engineering & 3D', labelAr: 'الهندسة و 3D' },
  { value: 'art-math', labelEn: 'Art & Geometry', labelAr: 'الفن والهندسة' },
  { value: 'games', labelEn: 'Games', labelAr: 'الألعاب' },
];

export function formatPlatformLabel(platform: PlatformTier, lang: Language): string {
  if (lang !== 'ar') return platform;
  if (platform === 'Mobile First') return 'مناسب للجوال';
  if (platform === 'Desktop 3D') return 'كمبيوتر 3D';
  return 'كل الأجهزة';
}

/**
 * Season 01 — Complete 30-Day Open-Source Lineup.
 *
 * The records themselves live in `experiments.catalog.json` so that the
 * governance / activation scripts can read and update them with plain
 * `JSON.parse` instead of brittle regular expressions over TypeScript source.
 */
export const SEASON_ONE_EXPERIMENTS: ExperimentRecord[] =
  catalogData as unknown as ExperimentRecord[];

/** Unified lifelong registry (append future seasons here without changing UI routes) */
export const ALL_EXPERIMENTS: ExperimentRecord[] = [...SEASON_ONE_EXPERIMENTS];

export function getAdjacentLiveExperiments(currentId: string): {
  prev: ExperimentRecord | null;
  next: ExperimentRecord | null;
} {
  const live = ALL_EXPERIMENTS.filter((e) => e.status === 'live');
  if (live.length <= 1) return { prev: null, next: null };
  const idx = live.findIndex((e) => e.id === currentId);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? live[idx - 1] : live[live.length - 1],
    next: idx < live.length - 1 ? live[idx + 1] : live[0],
  };
}
