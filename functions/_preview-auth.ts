import {
  MAIN_SITE_SECURITY_HEADERS,
  PREVIEW_COOKIE_NAME,
  PREVIEW_TTL_SECONDS,
  PagesContext,
  createPreviewCookieValue,
  timingSafeEqual,
} from './_lib/previewAuth';

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return '/';
  if (/^\/lab\/\d{3,4}-[a-z0-9-]+$/.test(raw)) return raw;
  return '/';
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const nextPath = sanitizeNextPath(url.searchParams.get('next'));
  const isHttps = url.protocol === 'https:';
  const secureAttr = isHttps ? '; Secure' : '';

  if (url.searchParams.get('logout') === '1') {
    return new Response(null, {
      status: 302,
      headers: {
        ...MAIN_SITE_SECURITY_HEADERS,
        Location: '/',
        'Cache-Control': 'no-store',
        'Set-Cookie': `${PREVIEW_COOKIE_NAME}=; HttpOnly${secureAttr}; SameSite=Lax; Path=/; Max-Age=0`,
      },
    });
  }

  const expectedSecret = context.env.STUDIO_PREVIEW_SECRET?.trim();
  const providedKey = url.searchParams.get('key')?.trim() ?? '';

  // Return 404 when unconfigured or invalid to avoid disclosing endpoint existence
  if (!expectedSecret || !providedKey || !timingSafeEqual(providedKey, expectedSecret)) {
    return new Response('Not Found', {
      status: 404,
      headers: {
        ...MAIN_SITE_SECURITY_HEADERS,
        'Cache-Control': 'no-store',
      },
    });
  }

  const token = await createPreviewCookieValue(expectedSecret);
  return new Response(null, {
    status: 302,
    headers: {
      ...MAIN_SITE_SECURITY_HEADERS,
      Location: nextPath,
      'Cache-Control': 'no-store',
      'Set-Cookie': `${PREVIEW_COOKIE_NAME}=${token}; HttpOnly${secureAttr}; SameSite=Lax; Path=/; Max-Age=${PREVIEW_TTL_SECONDS}`,
    },
  });
}
