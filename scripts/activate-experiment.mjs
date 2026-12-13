#!/usr/bin/env node
/**
 * Interactive Lab — Safe Experiment Activation Script
 *
 * Used by the automated Vault -> Public Pull Request workflow (or locally)
 * to flip a single scheduled experiment to status: 'live' with a verified htmlPath.
 *
 * The catalog is plain JSON (`src/domain/experiments.catalog.json`), so it is
 * read and rewritten with JSON.parse / JSON.stringify — never with regexes.
 *
 * Usage:
 *   node scripts/activate-experiment.mjs <experiment-id>
 * Example:
 *   node scripts/activate-experiment.mjs 002-light-bender-lab
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT_DIR = process.cwd();
const CATALOG_FILE = path.resolve(ROOT_DIR, 'src/domain/experiments.catalog.json');
const EXPERIMENTS_PUBLIC_DIR = path.resolve(ROOT_DIR, 'public/experiments');
const NATIVE_EXPERIMENT_ID = '001-black-hole';

const experimentId = (process.argv[2] || '').trim();

if (!/^\d{3,4}-[a-z0-9-]+$/.test(experimentId)) {
  console.error(`Invalid experiment ID "${experimentId}". Expected format: 002-light-bender-lab or 100-quantum-lab`);
  process.exit(1);
}

if (experimentId === NATIVE_EXPERIMENT_ID) {
  console.error(`Experiment "${NATIVE_EXPERIMENT_ID}" is a native React Canvas simulation and is already live.`);
  process.exit(1);
}

const targetHtmlPath = path.resolve(EXPERIMENTS_PUBLIC_DIR, experimentId, 'index.html');
if (!targetHtmlPath.startsWith(EXPERIMENTS_PUBLIC_DIR + path.sep)) {
  console.error('Path confinement check failed.');
  process.exit(1);
}

if (!fs.existsSync(targetHtmlPath)) {
  console.error(`Cannot activate "${experimentId}": expected file not found at public/experiments/${experimentId}/index.html`);
  process.exit(1);
}

let catalog;
try {
  catalog = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
} catch (error) {
  console.error(`Catalog is not valid JSON: ${error.message}`);
  process.exit(1);
}

if (!Array.isArray(catalog)) {
  console.error('Catalog root must be a JSON array of experiment records.');
  process.exit(1);
}

const record = catalog.find((entry) => entry && entry.id === experimentId);
if (!record) {
  console.error(`Experiment ID "${experimentId}" was not found in src/domain/experiments.catalog.json`);
  process.exit(1);
}

const publicUrl = `/experiments/${experimentId}/index.html`;

record.status = 'live';
record.htmlPath = publicUrl;

fs.writeFileSync(CATALOG_FILE, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
console.log(`Activated "${experimentId}" -> ${publicUrl} in src/domain/experiments.catalog.json`);
