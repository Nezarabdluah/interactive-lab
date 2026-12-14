/**
 * Interactive Lab — Catalog & Governance regression tests.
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
