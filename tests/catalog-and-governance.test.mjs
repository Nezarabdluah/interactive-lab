/**
 * QOR — Catalog & Governance regression tests.
 *
 * Runs on the built-in Node.js test runner (zero extra dependencies):
 *   npm test
 *
 * Covered:
 *   1. Catalog structure, id/day uniqueness and bilingual copy.
 *   2. `scripts/governance-check.mjs` must pass on a healthy repository.
 *   3. `scripts/activate-experiment.mjs` must reject malformed ids,
 *      path-traversal attempts, the native lab, and missing files —
 *      without ever mutating the catalog.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG_FILE = path.join(ROOT, 'src', 'domain', 'experiments.catalog.json');
const GOVERNANCE_SCRIPT = path.join(ROOT, 'scripts', 'governance-check.mjs');
const ACTIVATE_SCRIPT = path.join(ROOT, 'scripts', 'activate-experiment.mjs');

const ALLOWED_TRACKS = new Set(['space', 'physics', 'engineering', 'art-math', 'games']);
const ALLOWED_PLATFORMS = new Set(['Cross-Platform', 'Mobile First', 'Desktop 3D']);
const ALLOWED_STATUSES = new Set(['live', 'scheduled']);
const EXPERIMENT_ID_PATTERN = /^\d{3,4}-[a-z0-9-]+$/;
const ARABIC_PATTERN = /[\u0600-\u06FF]/;
const LATIN_PATTERN = /[A-Za-z]/;
const HTML_PATH_PATTERN = /^\/experiments\/[a-z0-9/_-]+\.html$/;
const NATIVE_EXPERIMENT_ID = '001-black-hole';

function readCatalog() {
  return JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
}

function runScript(scriptPath, args = []) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 60_000,
  });
}

function snapshotCatalog() {
  return fs.readFileSync(CATALOG_FILE, 'utf8');
}

test('catalog is a well-formed array of 30 experiment records', () => {
  const catalog = readCatalog();

  assert.ok(Array.isArray(catalog), 'catalog root must be an array');
  assert.equal(catalog.length, 30, 'Season 01 must contain exactly 30 records');
});

test('experiment ids and days are unique and correctly formatted', () => {
  const catalog = readCatalog();
  const ids = new Set();
  const days = new Set();

  for (const record of catalog) {
    assert.match(record.id, EXPERIMENT_ID_PATTERN, `invalid id: ${record.id}`);
    assert.ok(!ids.has(record.id), `duplicate id: ${record.id}`);
    ids.add(record.id);

    assert.ok(Number.isInteger(record.day) && record.day >= 1, `invalid day for ${record.id}`);
    assert.ok(!days.has(record.day), `duplicate day: ${record.day}`);
    days.add(record.day);
  }
});

test('every record carries valid taxonomy and a bilingual EN/AR copy', () => {
  const catalog = readCatalog();

  for (const record of catalog) {
    for (const field of ['id', 'titleEn', 'titleAr', 'summaryEn', 'summaryAr']) {
      assert.equal(typeof record[field], 'string', `${record.id}: ${field} must be a string`);
      assert.ok(
        record[field].trim().length > 0,
        `${record.id}: ${field} must not be empty`
      );
    }

    assert.match(record.titleEn, LATIN_PATTERN, `${record.id}: titleEn must contain Latin text`);
    assert.match(record.summaryEn, LATIN_PATTERN, `${record.id}: summaryEn must contain Latin text`);
    assert.match(record.titleAr, ARABIC_PATTERN, `${record.id}: titleAr must contain Arabic text`);
    assert.match(record.summaryAr, ARABIC_PATTERN, `${record.id}: summaryAr must contain Arabic text`);

    assert.ok(ALLOWED_TRACKS.has(record.track), `${record.id}: unknown track "${record.track}"`);
    assert.ok(
      ALLOWED_PLATFORMS.has(record.platform),
      `${record.id}: unknown platform "${record.platform}"`
    );
    assert.ok(
      ALLOWED_STATUSES.has(record.status),
      `${record.id}: unknown status "${record.status}"`
    );
  }
});

test('the native lab stays live and every other live experiment ships a verified htmlPath', () => {
  const catalog = readCatalog();
  const live = catalog.filter((record) => record.status === 'live');

  assert.ok(live.length >= 1, 'at least one experiment must be live');

  const native = live.find((record) => record.id === NATIVE_EXPERIMENT_ID);
  assert.ok(native, `the native lab ${NATIVE_EXPERIMENT_ID} must stay live`);
  assert.equal(native.htmlPath, undefined, 'the native lab must not declare an htmlPath');

  for (const record of live) {
    if (record.id === NATIVE_EXPERIMENT_ID) continue;
    assert.match(
      record.htmlPath ?? '',
      HTML_PATH_PATTERN,
      `${record.id}: a published experiment must declare a verified htmlPath`
    );
  }
});

test('governance-check passes on the current repository', () => {
  const result = runScript(GOVERNANCE_SCRIPT);

  assert.equal(
    result.status,
    0,
    `governance-check failed:\n${result.stdout}\n${result.stderr}`
  );
  assert.match(result.stdout, /Governance Gate PASSED/);
});

test('activate-experiment rejects malformed ids and path traversal attempts', () => {
  const before = snapshotCatalog();
  const rejected = [
    '../evil',
    '../../etc/passwd',
    '002-light-bender-lab/../../escape',
    '..%2F..%2Fetc',
    'not-an-id',
    '001-black-hole',
    '999-does-not-exist',
  ];

  for (const attempt of rejected) {
    const result = runScript(ACTIVATE_SCRIPT, [attempt]);
    assert.notEqual(
      result.status,
      0,
      `activate-experiment must reject "${attempt}" but exited 0`
    );
    assert.ok(
      (result.stderr || '').trim().length > 0,
      `activate-experiment must explain why "${attempt}" was rejected`
    );
  }

  assert.equal(snapshotCatalog(), before, 'catalog must not be mutated by rejected attempts');

  const catalog = readCatalog();
  assert.ok(
    catalog.filter((record) => record.status === 'live').length >= 1,
    'no experiment may be activated by a rejected attempt'
  );
});

test('activate-experiment rejects ids without any argument', () => {
  const before = snapshotCatalog();
  const result = runScript(ACTIVATE_SCRIPT);

  assert.notEqual(result.status, 0);
  assert.equal(snapshotCatalog(), before);
});

function parseCloudflareHeadersFile(content) {
  const blocks = new Map();
  let currentRoute = null;
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (!rawLine.startsWith(' ') && !rawLine.startsWith('\t')) {
      currentRoute = line;
      if (!blocks.has(currentRoute)) blocks.set(currentRoute, []);
    } else if (currentRoute) {
      blocks.get(currentRoute).push(line);
    }
  }
  return blocks;
}

test('Cloudflare _headers keeps strict CSP on /* and detaches it on /experiments/* and /studio-preview', () => {
  const headersPath = path.join(ROOT, 'public', '_headers');
  const blocks = parseCloudflareHeadersFile(fs.readFileSync(headersPath, 'utf8'));

  const rootRules = blocks.get('/*') ?? [];
  const rootCsp = rootRules.find((r) => r.startsWith('Content-Security-Policy:'));
  assert.ok(rootCsp, '/* must declare a Content-Security-Policy header');
  assert.match(rootCsp, /script-src 'self';/, '/* must keep strict script-src self');
  assert.doesNotMatch(
    rootCsp,
    /script-src[^;]*'unsafe-inline'/,
    '/* must not allow unsafe-inline scripts on the main app'
  );

  for (const route of ['/experiments/*', '/studio-preview', '/studio-preview/*']) {
    const rules = blocks.get(route) ?? [];
    assert.ok(rules.length > 0, `_headers must define a rule block for ${route}`);
    assert.ok(
      rules.includes('! Content-Security-Policy'),
      `${route} must detach inherited /* Content-Security-Policy (! Content-Security-Policy)`
    );
    assert.ok(
      rules.includes('! Referrer-Policy'),
      `${route} must detach inherited /* Referrer-Policy (! Referrer-Policy)`
    );
    const csp = rules.find((r) => r.startsWith('Content-Security-Policy:'));
    assert.ok(csp, `${route} must set its own Content-Security-Policy`);
    assert.match(
      csp,
      /script-src[^;]*'unsafe-inline'/,
      `${route} must allow inline scripts for standalone HTML simulations`
    );
  }

  for (const route of ['/studio-preview', '/studio-preview/*']) {
    const rules = blocks.get(route) ?? [];
    const csp = rules.find((r) => r.startsWith('Content-Security-Policy:')) ?? '';
    assert.match(
      csp,
      /frame-src[^;]*'self'/,
      `${route} must allow self frame-src so the inner srcdoc preview frame can mount`
    );
  }
});

test('Studio preview bridge isolates untrusted local HTML from the host app', () => {
  const bridgePath = path.join(ROOT, 'public', 'studio-preview', 'index.html');
  assert.ok(fs.existsSync(bridgePath), 'public/studio-preview/index.html must exist');
  const bridgeHtml = fs.readFileSync(bridgePath, 'utf8');

  assert.match(
    bridgeHtml,
    /event\.origin\s*!==\s*window\.location\.origin/,
    'studio preview bridge must verify event.origin === window.location.origin'
  );
  assert.match(
    bridgeHtml,
    /event\.source\s*!==\s*window\.parent/,
    'studio preview bridge must verify event.source === window.parent'
  );
  assert.doesNotMatch(
    bridgeHtml,
    /allow-same-origin/,
    'inner srcdoc preview iframe must not grant allow-same-origin'
  );

  const stagePath = path.join(ROOT, 'src', 'features', 'lab-shell', 'HtmlExperimentStage.tsx');
  const stageSrc = fs.readFileSync(stagePath, 'utf8');
  assert.match(
    stageSrc,
    /\/studio-preview\/index\.html/,
    'HtmlExperimentStage must load local previews via the /studio-preview/index.html bridge'
  );
  assert.doesNotMatch(
    stageSrc,
    /\bsrcDoc\s*=/,
    'HtmlExperimentStage must not render untrusted local HTML directly via srcDoc under /* CSP'
  );
});

test('QOR brand assets exist and public footer hides Creator Studio', () => {
  for (const rel of [
    'public/favicon.svg',
    'public/og-cover.jpg',
    'public/covers/001-black-hole.jpg',
    'public/brand/qor-mark.png',
    'public/brand/qor-mark-512.png',
    'public/brand/qor-banner.jpg',
    'public/brand/qor-card.jpg',
  ]) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `missing required brand asset: ${rel}`);
    assert.ok(fs.statSync(full).size > 200, `brand asset looks empty: ${rel}`);
  }

  const css = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');
  assert.match(css, /color-scheme:\s*dark/, 'index.css must enforce dark color-scheme for native scrollbars');
  assert.match(css, /html\[dir="rtl"\]\s+\.font-mono-tabular/, 'index.css must override font-mono-tabular in RTL to preserve Arabic cursive joining');

  const footerSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'features', 'navigation', 'SiteFooter.tsx'),
    'utf8'
  );
  assert.doesNotMatch(
    footerSrc,
    /onUnlockCreator|Creator Studio/i,
    'SiteFooter must keep Creator Studio hidden from public visitors'
  );
});

test('Cloudflare Pages Functions enforce secret preview auth and Dynamic OG security headers', () => {
  const authFn = fs.readFileSync(path.join(ROOT, 'functions', '_preview-auth.ts'), 'utf8');
  assert.match(authFn, /timingSafeEqual/, '_preview-auth must use constant-time comparison');
  assert.match(authFn, /HttpOnly/, '_preview-auth cookie must be HttpOnly');
  assert.match(authFn, /status:\s*404/, '_preview-auth must return 404 on invalid/unconfigured key');

  const draftFn = fs.readFileSync(
    path.join(ROOT, 'functions', 'preview-drafts', '[id].ts'),
    'utf8'
  );
  assert.match(draftFn, /verifyPreviewCookie/, 'preview-drafts must verify signed preview cookie');
  assert.match(draftFn, /EXPERIMENT_SECURITY_HEADERS/, 'preview-drafts must attach experiment CSP');

  const labFn = fs.readFileSync(path.join(ROOT, 'functions', 'lab', '[id].ts'), 'utf8');
  assert.match(labFn, /MAIN_SITE_SECURITY_HEADERS/, 'lab OG function must preserve strict main CSP');
  assert.match(labFn, /HTMLRewriter/, 'lab OG function must rewrite OG metadata cleanly');
});
