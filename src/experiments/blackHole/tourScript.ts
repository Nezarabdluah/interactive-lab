import { BlackHoleParams, TourAct } from '../../domain/experiments';

export const DEFAULT_BLACK_HOLE_PARAMS: BlackHoleParams = {
  gravity: 1.18,
  spin: 0.95,
  diskDensity: 1.15,
  lensing: 1.32,
  timeScale: 1.0,
  zoom: 1.02,
  showTrails: true,
  showJets: false,
  showGrid: false,
};

export interface TourAct3D extends TourAct {
  cameraYaw: number;
  cameraPitch: number;
}

/**
 * 5-Act Choreographed 3D Orbital Flight ("Auto-Explore Everything")
 * Maintains wide IMAX cosmic framing across every act so the full event horizon,
 * bent upper/lower disk arches, spacetime funnel, and relativistic jets stay crisp.
 */
export const BLACK_HOLE_TOUR_ACTS: TourAct3D[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 4.5,
    titleEn: 'Act I · Event Horizon & Photon Ring',
    titleAr: 'المشهد ١ · أفق الحدث وحلقة الفوتونات',
    captionEn:
      'Equatorial approach — general-relativity geodesics bend the far side of the disk seamlessly over the shadow.',
    captionAr:
      'اقتراب استوائي — انحناء أشعة الضوء يكشف الجهة الخلفية للقرص فوق وتحت أفق الحدث بسلاسة.',
    cameraYaw: 0.32,
    cameraPitch: 0.14,
    targetParams: {
      gravity: 1.15,
      spin: 0.95,
      diskDensity: 1.15,
      lensing: 1.32,
      timeScale: 0.92,
      zoom: 1.04,
      showTrails: true,
      showJets: false,
      showGrid: false,
    },
  },
  {
    id: 2,
    startSec: 4.5,
    endSec: 9.5,
    titleEn: 'Act II · Spacetime Gravity Funnel',
    titleAr: 'المشهد ٢ · انحناء نسيج الزمكان ثلاثي الأبعاد',
    captionEn:
      'Climbing above the orbital plane reveals Einstein spacetime geometry plunging into the singularity.',
    captionAr:
      'صعود الكاميرا فوق المدار يكشف قمع انحناء الزمكان وهو يهوي نحو التفرد الجاذبي.',
    cameraYaw: 1.55,
    cameraPitch: 0.62,
    targetParams: {
      gravity: 1.48,
      spin: 1.12,
      diskDensity: 1.18,
      lensing: 1.55,
      timeScale: 1.0,
      zoom: 0.86,
      showTrails: true,
      showJets: false,
      showGrid: true,
    },
    triggerEvent: 'burst',
  },
  {
    id: 3,
    startSec: 9.5,
    endSec: 15,
    titleEn: 'Act III · 3D Tidal Disruption',
    titleAr: 'المشهد ٣ · تمزّق مدّي للنجوم ثلاثياً',
    captionEn:
      'Binary star streams dive across the Roche limit, stretching into luminous ribbons before impact.',
    captionAr:
      'نجوم مزدوجة تنجرف نحو حد روش وتتمزق إلى خيوط بلازما مضيئة قبل ابتلاعها.',
    cameraYaw: 2.95,
    cameraPitch: 0.22,
    targetParams: {
      gravity: 1.65,
      spin: 1.32,
      diskDensity: 1.28,
      lensing: 1.62,
      timeScale: 1.12,
      zoom: 1.16,
      showTrails: true,
      showJets: false,
      showGrid: false,
    },
    triggerEvent: 'binary',
  },
  {
    id: 4,
    startSec: 15,
    endSec: 20.5,
    titleEn: 'Act IV · Relativistic Quasar Jets',
    titleAr: 'المشهد ٤ · النفاثات القطبية النسبية',
    captionEn:
      'Maximum Kerr frame-dragging fires helical plasma jets straight along the rotational poles.',
    captionAr:
      'الدوران الفائق يطلق نفاثات بلازما حلزونية بسرعة قريبة من الضوء على طول المحور القطبي.',
    cameraYaw: 4.5,
    cameraPitch: -0.22,
    targetParams: {
      gravity: 1.75,
      spin: 1.68,
      diskDensity: 1.38,
      lensing: 1.68,
      timeScale: 1.25,
      zoom: 0.78,
      showTrails: true,
      showJets: true,
      showGrid: false,
    },
    triggerEvent: 'jet',
  },
  {
    id: 5,
    startSec: 20.5,
    endSec: 25,
    titleEn: 'Act V · Photon Sphere Close Pass',
    titleAr: 'المشهد ٥ · التحليق قرب كرة الفوتونات',
    captionEn:
      'Skimming the Doppler-beamed horizon — drag anywhere to orbit freely or tap to sling 3D stars.',
    captionAr:
      'تحليق قريب بمحاذاة الأفق — اسحب لتدوير الكاميرا 360° أو انقر لإطلاق نجوم ثلاثية الأبعاد.',
    cameraYaw: 5.95,
    cameraPitch: 0.11,
    targetParams: {
      gravity: 1.25,
      spin: 1.05,
      diskDensity: 1.22,
      lensing: 1.42,
      timeScale: 0.88,
      zoom: 1.34,
      showTrails: true,
      showJets: false,
      showGrid: false,
    },
  },
];

export const AUTO_TOUR_DURATION_SEC = 25;
