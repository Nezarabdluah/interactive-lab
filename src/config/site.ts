export interface VerifiedGithubRepo {
  name: string;
  url: string;
  language: string;
  stars?: number;
  summaryEn: string;
  summaryAr: string;
}

export const SITE_CONFIG = {
  brandEn: 'QOR',
  brandAr: 'QOR',
  seasonBadgeEn: 'SEASON 01',
  seasonBadgeAr: 'الموسم 01',
  creatorName: 'Nezar',
  githubUsername: 'Nezarabdluah',
  license: 'MIT',
  recommendedRepoName: 'qor',
  siteUrl: 'https://qor-lab.pages.dev',
  githubProfileUrl: 'https://github.com/Nezarabdluah',
  githubRepoUrl: 'https://github.com/Nezarabdluah/qor',
  // Set your official YouTube / Facebook URLs here once channels are live;
  // empty strings keep the links cleanly hidden until configured.
  social: {
    youtubeUrl: '' as string,
    facebookUrl: '' as string,
  },
  logo: '/brand/qor-mark.png',
  assets: {
    blackHoleCover: '/covers/001-black-hole.jpg',
    brandBanner: '/brand/qor-banner.jpg',
    brandCard: '/brand/qor-card.jpg',
    observatoryBanner: '/brand/qor-banner.jpg',
  },
} as const;

export function getExperimentSourceUrl(experimentId: string): string {
  if (experimentId === '001-black-hole') {
    return `${SITE_CONFIG.githubRepoUrl}/tree/main/src/experiments/blackHole`;
  }
  return `${SITE_CONFIG.githubRepoUrl}/tree/main/public/experiments/${experimentId}`;
}

export const VERIFIED_GITHUB_REPOS: VerifiedGithubRepo[] = [
  {
    name: 'My-Programming-Workflow',
    url: 'https://github.com/Nezarabdluah/My-Programming-Workflow',
    language: 'Python',
    stars: 5,
    summaryEn:
      'A governance and operating system for AI coding agents — controlling execution, context, verification, evidence, and project memory.',
    summaryAr:
      'نظام حوكمة وتشغيل لوكلاء البرمجة بالذكاء الاصطناعي لضبط التنفيذ والسياق والتحقق والأدلة وذاكرة المشروع.',
  },
  {
    name: 'scrapy-playwright-scraper',
    url: 'https://github.com/Nezarabdluah/scrapy-playwright-scraper',
    language: 'Python',
    summaryEn:
      'Automated web data extraction pipeline combining Scrapy crawling architecture with Playwright browser rendering.',
    summaryAr:
      'منظومة استخراج بيانات آلية تجمع بين قوة Scrapy ومحرك المتصفح Playwright.',
  },
  {
    name: 'WaCloud-Sender',
    url: 'https://github.com/Nezarabdluah/WaCloud-Sender',
    language: 'Python',
    summaryEn:
      'Messaging automation toolkit engineered for the official WhatsApp Cloud API.',
    summaryAr:
      'أداة أتمتة رسائل مبنية للتكامل مع واجهة WhatsApp Cloud API الرسمية.',
  },
];
