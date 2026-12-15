#!/usr/bin/env node
/**
 * QOR — Automated Release Governance & Security Gate
 *
 * Enforces repository hygiene, secret-leak prevention, standalone HTML safety,
 * file-size budgets, and catalog integrity on every push & Pull Request.
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import vm from 'node:vm';

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const EXPERIMENTS_PUBLIC_DIR = path.resolve(PUBLIC_DIR, 'experiments');
const CATALOG_FILE = path.resolve(ROOT_DIR, 'src/domain/experiments.catalog.json');

const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB cap per standalone experiment

const ALLOWED_TRACKS = new Set(['space', 'physics', 'engineering', 'art-math', 'games']);
const ALLOWED_PLATFORMS = new Set(['Cross-Platform', 'Mobile First', 'Desktop 3D']);
const ALLOWED_STATUSES = new Set(['live', 'scheduled']);
const NATIVE_EXPERIMENT_ID = '001-black-hole';
const HTML_PATH_PATTERN = /^\/experiments\/[a-z0-9/_-]+\.html$/;
const EXPERIMENT_ID_PATTERN = /^\d{3,4}-[a-z0-9-]+$/;

// Trusted open-source CDNs allowed if a standalone experiment loads an external library
const ALLOWED_SCRIPT_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'unpkg.com',
  'cdnjs.cloudflare.com',
  'esm.sh',
]);

// Secret / credential leak signatures that must NEVER appear in public repo files
const SECRET_PATTERNS = [
  { name: 'GitHub Classic PAT', regex: /\bghp_[A-Za-z0-9]{20,}\b/ },
  { name: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'OpenAI / Stripe Secret Key', regex: /\bsk-(?:live|proj|test)?-?[A-Za-z0-9]{24,}\b/ },
  { name: 'AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Private Cryptographic Key', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

// Suspicious patterns inside published standalone HTML experiments
const UNSAFE_HTML_PATTERNS = [
  { name: 'Parent frame navigation escape', regex: /\b(?:window\.)?(?:top|parent)\.location\b/i },
  { name: 'Cookie access inside simulation', regex: /\bdocument\.cookie\b/i },
  { name: 'Parent storage access', regex: /\b(?:top|parent)\.(?:localStorage|sessionStorage)\b/i },
  { name: 'Meta refresh external redirect', regex: /<meta[^>]+http-equiv\s*=\s*["']?refresh["']?/i },
];

const errors = [];
const warnings = [];

function fail(message) {
  errors.push(message);
}

function warn(message) {
  warnings.push(message);
}

function isConfinedTo(targetPath, baseDir) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget === resolvedBase || resolvedTarget.startsWith(resolvedBase + path.sep);
}

function walkFiles(dir, extensions) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, extensions));
    } else if (extensions.some((ext) => entry.name.toLowerCase().endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

function scanSecretsInDirectory(dir, extensions) {
  const files = walkFiles(dir, extensions);
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, 'utf8');
    const rel = path.relative(ROOT_DIR, filePath);
    for (const rule of SECRET_PATTERNS) {
      if (rule.regex.test(content)) {
        fail(`Secret leak detected (${rule.name}) in ${rel}`);
      }
    }
  }
  return files.length;
}

function validateStandaloneHtmlFiles() {
  const htmlFiles = walkFiles(EXPERIMENTS_PUBLIC_DIR, ['.html']);
  for (const filePath of htmlFiles) {
    const rel = path.relative(ROOT_DIR, filePath);

    if (!isConfinedTo(filePath, EXPERIMENTS_PUBLIC_DIR)) {
      fail(`Path escape detected outside public/experiments: ${rel}`);
      continue;
    }

    // Enforce clean URL-safe ASCII paths inside public/experiments/
    const relFromExperiments = path.relative(EXPERIMENTS_PUBLIC_DIR, filePath).replace(/\\/g, '/');
    if (!/^[a-z0-9/_-]+\.html$/.test(relFromExperiments)) {
      fail(`Non-standard experiment path "${relFromExperiments}" — use lowercase ASCII letters, digits, hyphens, and "/" only.`);
    }

    const stat = fs.statSync(filePath);
    if (stat.size > MAX_HTML_BYTES) {
      fail(`Experiment "${rel}" exceeds 2 MB size budget (${(stat.size / 1024 / 1024).toFixed(2)} MB).`);
    }

    const content = fs.readFileSync(filePath, 'utf8');

    for (const rule of SECRET_PATTERNS) {
      if (rule.regex.test(content)) {
        fail(`Secret leak detected (${rule.name}) in ${rel}`);
      }
    }

    for (const rule of UNSAFE_HTML_PATTERNS) {
      if (rule.regex.test(content)) {
        fail(`Blocked unsafe browser pattern (${rule.name}) in ${rel}`);
      }
    }

    // Inspect external <script src="..."> URLs
    const scriptSrcRegex = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
    let match;
    while ((match = scriptSrcRegex.exec(content)) !== null) {
      const rawUrl = match[1].trim();
      if (/^https?:\/\//i.test(rawUrl)) {
        try {
          const parsed = new URL(rawUrl);
          if (parsed.protocol !== 'https:') {
            fail(`Insecure HTTP script URL "${rawUrl}" in ${rel} — HTTPS is required.`);
          } else if (!ALLOWED_SCRIPT_HOSTS.has(parsed.hostname)) {
            fail(`Untrusted external script host "${parsed.hostname}" in ${rel}. Allowed CDNs: ${[...ALLOWED_SCRIPT_HOSTS].join(', ')}`);
          }
        } catch {
          fail(`Malformed external script URL "${rawUrl}" in ${rel}`);
        }
      }
    }

    // Validate inline <script> JavaScript syntax
    const inlineScriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
    let inlineMatch;
    let scriptIdx = 0;
    while ((inlineMatch = inlineScriptRegex.exec(content)) !== null) {
      scriptIdx += 1;
      const body = inlineMatch[1].trim();
      if (!body) continue;
      try {
        new vm.Script(body, { filename: `${rel}#script-${scriptIdx}` });
      } catch (err) {
        fail(`Inline JavaScript syntax error in ${rel} (script #${scriptIdx}): ${err.message}`);
      }
    }

    // Warn on inline eval() usage
    if (/\beval\s*\(/.test(content)) {
      warn(`Found eval() in ${rel} — consider refactoring to pure functions.`);
    }
  }
  return htmlFiles.length;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateCatalogIntegrity() {
  if (!fs.existsSync(CATALOG_FILE)) {
    fail(`Missing catalog file: ${path.relative(ROOT_DIR, CATALOG_FILE)}`);
    return { total: 0, live: 0 };
  }

  let catalog;
  try {
    catalog = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
  } catch (error) {
    fail(`Catalog is not valid JSON (${path.relative(ROOT_DIR, CATALOG_FILE)}): ${error.message}`);
    return { total: 0, live: 0 };
  }

  if (!Array.isArray(catalog)) {
    fail('Catalog root must be a JSON array of experiment records.');
    return { total: 0, live: 0 };
  }

  const seenIds = new Set();
  const seenSeasonDays = new Set();
  let total = 0;
  let live = 0;

  catalog.forEach((record, index) => {
    const label = isNonEmptyString(record?.id) ? record.id : `record #${index}`;
    if (record === null || typeof record !== 'object' || Array.isArray(record)) {
      fail(`Catalog entry ${label} must be a JSON object.`);
      return;
    }

    const id = record.id;
    const day = record.day;
    const status = record.status;
    const season = record.season ?? 1;

    for (const field of ['id', 'titleEn', 'titleAr', 'summaryEn', 'summaryAr']) {
      if (!isNonEmptyString(record[field])) {
        fail(`Catalog entry ${label} is missing a non-empty "${field}".`);
      }
    }

    if (!Number.isInteger(day) || day < 1) {
      fail(`Catalog entry ${label} has an invalid "day" (${JSON.stringify(day)}).`);
    }

    if (!ALLOWED_TRACKS.has(record.track)) {
      fail(`Catalog entry ${label} has an unknown "track" (${JSON.stringify(record.track)}).`);
    }

    if (!ALLOWED_PLATFORMS.has(record.platform)) {
      fail(`Catalog entry ${label} has an unknown "platform" (${JSON.stringify(record.platform)}).`);
    }

    if (!ALLOWED_STATUSES.has(status)) {
      fail(`Catalog entry ${label} has an unknown "status" (${JSON.stringify(status)}).`);
      return;
    }

    if (record.season !== undefined && (!Number.isInteger(record.season) || record.season < 1)) {
      fail(`Catalog entry ${label} has an invalid "season" (${JSON.stringify(record.season)}).`);
    }

    if (record.htmlPath !== undefined && !isNonEmptyString(record.htmlPath)) {
      fail(`Catalog entry ${label} has an invalid "htmlPath".`);
    }

    if (
      record.cover !== undefined &&
      (!isNonEmptyString(record.cover) ||
        !/^\/[a-z0-9/_-]+\.(?:jpg|jpeg|png|webp)$/i.test(record.cover))
    ) {
      fail(`Catalog entry ${label} has an invalid "cover" path (${JSON.stringify(record.cover)}).`);
    }

    if (
      record.videoUrl !== undefined &&
      (!isNonEmptyString(record.videoUrl) || !/^https:\/\//i.test(record.videoUrl))
    ) {
      fail(`Catalog entry ${label} has an invalid "videoUrl" (must be https://).`);
    }

    if (
      record.releaseAt !== undefined &&
      (!isNonEmptyString(record.releaseAt) || Number.isNaN(Date.parse(record.releaseAt)))
    ) {
      fail(`Catalog entry ${label} has an invalid ISO-8601 "releaseAt" (${JSON.stringify(record.releaseAt)}).`);
    }

    total += 1;

    if (!EXPERIMENT_ID_PATTERN.test(String(id))) {
      fail(`Invalid experiment ID format "${id}" — expected 3-4 digit prefix like "002-light-bender-lab" or "100-quantum-tunnel".`);
    }

    if (seenIds.has(id)) {
      fail(`Duplicate experiment ID "${id}" in ${path.relative(ROOT_DIR, CATALOG_FILE)}`);
    }
    seenIds.add(id);

    const seasonDayKey = `S${season}:D${day}`;
    if (seenSeasonDays.has(seasonDayKey)) {
      fail(`Duplicate Season ${season} Day ${day} in ${path.relative(ROOT_DIR, CATALOG_FILE)}`);
    }
    seenSeasonDays.add(seasonDayKey);

    if (status !== 'live') return;

    live += 1;
    if (id === NATIVE_EXPERIMENT_ID) return;

    if (!isNonEmptyString(record.htmlPath)) {
      fail(`Live experiment "${id}" is missing htmlPath in ${path.relative(ROOT_DIR, CATALOG_FILE)}`);
      return;
    }

    const htmlPath = record.htmlPath;
    if (!HTML_PATH_PATTERN.test(htmlPath)) {
      fail(`Invalid htmlPath "${htmlPath}" for "${id}" — must start with "/experiments/" and end with ".html".`);
      return;
    }

    const diskPath = path.resolve(PUBLIC_DIR, htmlPath.slice(1));
    if (!isConfinedTo(diskPath, EXPERIMENTS_PUBLIC_DIR)) {
      fail(`htmlPath "${htmlPath}" escapes public/experiments/`);
    } else if (!fs.existsSync(diskPath)) {
      fail(`Live experiment "${id}" points to missing file: public${htmlPath}`);
    }
  });

  if (total === 0) {
    fail('Catalog contains no experiment records.');
  }

  return { total, live };
}

console.log('QOR — Governance & Security Gate');
console.log('---------------------------------------------');

const scannedSourceCount =
  scanSecretsInDirectory(path.resolve(ROOT_DIR, 'src'), [
    '.ts',
    '.tsx',
    '.css',
    '.json',
  ]) +
  scanSecretsInDirectory(path.resolve(ROOT_DIR, 'functions'), ['.ts']);
const scannedHtmlCount = validateStandaloneHtmlFiles();
const catalogStats = validateCatalogIntegrity();

// Warn if any published HTML file under public/experiments/ is not linked by a live catalog record
try {
  const catalogRecords = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
  const livePaths = new Set(
    catalogRecords
      .filter((r) => r && r.status === 'live' && typeof r.htmlPath === 'string')
      .map((r) => path.resolve(PUBLIC_DIR, r.htmlPath.slice(1)))
  );
  for (const htmlFile of walkFiles(EXPERIMENTS_PUBLIC_DIR, ['.html'])) {
    if (!livePaths.has(path.resolve(htmlFile))) {
      warn(
        `Unlinked experiment HTML in public repo: ${path.relative(ROOT_DIR, htmlFile)} (keep scheduled drafts in the private vault until release day).`
      );
    }
  }
} catch {
  // Already reported by validateCatalogIntegrity
}

// Block private scratch uploads from leaking into the public repository
const privateScratchDir = path.resolve(PUBLIC_DIR, 'assets/aistudio');
if (fs.existsSync(privateScratchDir)) {
  const scratchFiles = fs.readdirSync(privateScratchDir).filter((f) => !f.startsWith('.'));
  if (scratchFiles.length > 0) {
    fail(`Private temporary assets found in public/assets/aistudio/: ${scratchFiles.join(', ')} — remove before publishing.`);
  }
}

// Block unignored local environment secret files
for (const envName of ['.env', '.env.local', '.env.production']) {
  if (fs.existsSync(path.resolve(ROOT_DIR, envName))) {
    fail(`Environment file "${envName}" should not be stored in the public repository — keep only ".env.example".`);
  }
}

console.log(`Scanned source files : ${scannedSourceCount}`);
console.log(`Scanned HTML labs    : ${scannedHtmlCount}`);
console.log(`Catalog experiments  : ${catalogStats.total} total (${catalogStats.live} live)`);

if (warnings.length > 0) {
  console.log('\nWarnings:');
  for (const w of warnings) {
    console.log(`  [WARN] ${w}`);
  }
}

if (errors.length > 0) {
  console.error('\nGovernance Gate FAILED:');
  for (const err of errors) {
    console.error(`  [FAIL] ${err}`);
  }
  process.exit(1);
}

console.log('\nGovernance Gate PASSED — all security and catalog checks verified.');
