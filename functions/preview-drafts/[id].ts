import {
  EXPERIMENT_SECURITY_HEADERS,
  PagesContext,
  verifyPreviewCookie,
} from '../_lib/previewAuth';

const ID_PATTERN = /^\d{3,4}-[a-z0-9-]+$/;

async function loadDraftHtml(
  id: string,
  env: PagesContext['env']
): Promise<string | null> {
  // 1. Cloudflare KV binding (fastest, if configured)
  if (env.STUDIO_DRAFTS_KV) {
    const fromDraftsKey = await env.STUDIO_DRAFTS_KV.get(`drafts/${id}.html`, 'text');
    if (fromDraftsKey) return fromDraftsKey;
    const fromFlatKey = await env.STUDIO_DRAFTS_KV.get(`${id}.html`, 'text');
    if (fromFlatKey) return fromFlatKey;
  }

  // 2. Private GitHub Vault repository (drafts/<id>.html or ready-to-publish/<id>.html)
  const repo = env.VAULT_GITHUB_REPO?.trim();
  const token = env.VAULT_GITHUB_TOKEN?.trim();
  if (repo && token && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    for (const folder of ['drafts', 'ready-to-publish']) {
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${folder}/${id}.html`;
      const res = await fetch(apiUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github.raw+json',
          'User-Agent': 'QOR-Preview-Vault',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      });
      if (res.ok) {
        return await res.text();
      }
    }
  }

  return null;
}

export async function onRequestGet(
  context: PagesContext<{ id: string }>
): Promise<Response> {
  const id = (context.params.id || '').trim();
  if (!ID_PATTERN.test(id)) {
    return new Response('Not Found', { status: 404 });
  }

  const authorized = await verifyPreviewCookie(context.request, context.env);
  if (!authorized) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  const html = await loadDraftHtml(id, context.env);
  if (!html) {
    return new Response(
      `<!doctype html><html lang="en"><body style="margin:0;background:#050507;color:#a1a1aa;font-family:system-ui;display:grid;place-items:center;height:100vh;text-align:center;padding:24px"><div><h2 style="color:#fafafa;margin:0 0 8px">Draft not found in Vault</h2><p style="margin:0;font-size:14px">Expected <code>drafts/${id}.html</code> in your configured private Vault or KV store.</p></div></body></html>`,
      {
        status: 404,
        headers: {
          ...EXPERIMENT_SECURITY_HEADERS,
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'private, no-store',
        },
      }
    );
  }

  return new Response(html, {
    status: 200,
    headers: {
      ...EXPERIMENT_SECURITY_HEADERS,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  });
}
