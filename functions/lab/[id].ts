import catalog from '../../src/domain/experiments.catalog.json';
import {
  MAIN_SITE_SECURITY_HEADERS,
  PagesContext,
  verifyPreviewCookie,
} from '../_lib/previewAuth';

interface CatalogRecord {
  id: string;
  day: number;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  status: 'live' | 'scheduled';
  cover?: string;
}

const RECORDS = catalog as CatalogRecord[];

export async function onRequestGet(
  context: PagesContext<{ id: string }>
): Promise<Response> {
  const url = new URL(context.request.url);
  const id = (context.params.id || '').trim();
  const record = RECORDS.find((item) => item.id === id);

  const assetRes = await context.env.ASSETS.fetch(
    new URL('/index.html', url.origin)
  );

  const previewAuthorized = await verifyPreviewCookie(
    context.request,
    context.env
  );

  const headers = new Headers(assetRes.headers);
  for (const [key, value] of Object.entries(MAIN_SITE_SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  headers.set('Content-Type', 'text/html; charset=utf-8');
  if (previewAuthorized) {
    headers.set('Cache-Control', 'private, no-store');
  } else {
    headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  }

  const baseResponse = new Response(assetRes.body, {
    status: assetRes.status,
    headers,
  });

  if (!record && !previewAuthorized) {
    return baseResponse;
  }

  const isAr = url.searchParams.get('lang') === 'ar';
  const title = record
    ? `${isAr ? record.titleAr : record.titleEn} — QOR`
    : 'QOR — Interactive Web Experiments';
  const description = record
    ? isAr
      ? record.summaryAr
      : record.summaryEn
    : 'A curated open-source laboratory of real-time physics, astrophysics, engineering, and generative web simulations.';
  const coverPath =
    record?.cover && /^\/[a-z0-9/_-]+\.(?:jpg|jpeg|png|webp)$/i.test(record.cover)
      ? record.cover
      : '/og-cover.jpg';
  const coverUrl = `${url.origin}${coverPath}`;
  const canonicalUrl = record ? `${url.origin}/lab/${record.id}` : url.origin;

  const rewriter = new HTMLRewriter()
    .on('title', {
      element(el) {
        if (record) el.setInnerContent(title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        if (record) el.setAttribute('content', description);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        if (record) el.setAttribute('content', title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        if (record) el.setAttribute('content', description);
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        if (record) el.setAttribute('content', coverUrl);
      },
    })
    .on('meta[property="og:image:alt"]', {
      element(el) {
        if (record) el.setAttribute('content', title);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        if (record) el.setAttribute('content', title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        if (record) el.setAttribute('content', description);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        if (record) el.setAttribute('content', coverUrl);
      },
    })
    .on('head', {
      element(el) {
        if (record) {
          el.append(
            `<meta property="og:url" content="${canonicalUrl}" /><link rel="canonical" href="${canonicalUrl}" />`,
            { html: true }
          );
        }
        if (previewAuthorized) {
          el.append('<meta name="qor-preview-authorized" content="1" />', {
            html: true,
          });
        }
      },
    });

  return rewriter.transform(baseResponse);
}
