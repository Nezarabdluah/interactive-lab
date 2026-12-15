export interface KvNamespaceLike {
  get(key: string, type?: 'text'): Promise<string | null>;
}

export interface PagesEnv {
  ASSETS: {
    fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
  };
  /** Secret key used to authorize /_preview-auth and sign the HttpOnly preview cookie */
  STUDIO_PREVIEW_SECRET?: string;
  /** Optional private GitHub vault repo in "owner/repo" form (e.g. "Nezarabdluah/interactive-lab-vault") */
  VAULT_GITHUB_REPO?: string;
  /** Optional fine-grained PAT with Contents: Read on the private vault repository */
  VAULT_GITHUB_TOKEN?: string;
  /** Optional Cloudflare KV namespace binding holding draft HTML files */
  STUDIO_DRAFTS_KV?: KvNamespaceLike;
}

export interface PagesContext<P extends Record<string, string> = Record<string, string>> {
  request: Request;
  env: PagesEnv;
  params: P;
  next: () => Promise<Response>;
}

interface HtmlRewriterElement {
  setAttribute(name: string, value: string): void;
  setInnerContent(content: string, options?: { html?: boolean }): void;
  append(content: string, options?: { html?: boolean }): void;
}

export interface HtmlRewriterLike {
  on(
    selector: string,
    handlers: { element?: (el: HtmlRewriterElement) => void }
  ): HtmlRewriterLike;
  transform(response: Response): Response;
}

declare global {
  // Cloudflare Pages runtime provides HTMLRewriter natively
  const HTMLRewriter: new () => HtmlRewriterLike;
}

export const PREVIEW_COOKIE_NAME = 'qor_preview';
export const PREVIEW_TTL_SECONDS = 14 * 24 * 60 * 60; // 14 days

export const MAIN_SITE_SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy':
    "default-src 'self'; base-uri 'self'; object-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; media-src 'self' blob: data:; worker-src 'self' blob:; manifest-src 'self'; frame-src 'self' blob: data:; frame-ancestors 'self'; form-action 'self'; upgrade-insecure-requests",
};

export const EXPERIMENT_SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy':
    "default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; script-src 'unsafe-inline' 'self' blob: https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://esm.sh; style-src 'unsafe-inline' 'self' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' blob: data: https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://esm.sh; worker-src 'self' blob:; frame-src 'none'; frame-ancestors 'self'",
};

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signPayload(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

export async function createPreviewCookieValue(secret: string): Promise<string> {
  const exp = String(Math.floor(Date.now() / 1000) + PREVIEW_TTL_SECONDS);
  const sig = await signPayload(secret, `qor-preview:${exp}`);
  return `${exp}.${sig}`;
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get('Cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return null;
}

export async function verifyPreviewCookie(
  request: Request,
  env: PagesEnv
): Promise<boolean> {
  const secret = env.STUDIO_PREVIEW_SECRET?.trim();
  if (!secret) return false;

  const raw = getCookie(request, PREVIEW_COOKIE_NAME);
  if (!raw) return false;

  const dot = raw.indexOf('.');
  if (dot <= 0) return false;

  const expStr = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (!/^\d+$/.test(expStr) || !sig) return false;

  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expected = await signPayload(secret, `qor-preview:${expStr}`);
  return timingSafeEqual(sig, expected);
}
