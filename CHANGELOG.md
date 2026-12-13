# Changelog

All notable changes to **Interactive Lab** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Automated Regression Suite:** dependency-free `npm test` suite on the built-in `node:test` runner (`tests/catalog-and-governance.test.mjs`) covering catalog integrity, the governance gate, and path-traversal / malformed-id rejection in `activate-experiment.mjs`. `npm run check` now runs `verify:governance && test && typecheck && build`, and CI mirrors the same order.
- **Reproducible Installs:** committed `package-lock.json`; CI now installs with `npm ci`.
- **Content Security Policy:** strict `Content-Security-Policy` on `public/_headers` for the main site (`script-src 'self'`) plus a dedicated policy for `/experiments/*` that only permits the audited CDNs (`cdn.jsdelivr.net`, `unpkg.com`, `cdnjs.cloudflare.com`, `esm.sh`).
- **Open Graph / Twitter cover** moved to `public/og-cover.jpg` and referenced as `/og-cover.jpg`, so external link previews resolve correctly.

### Changed
- **Catalog source of truth:** the 30 Season 01 records moved from TypeScript source into `src/domain/experiments.catalog.json`. `governance-check.mjs` and `activate-experiment.mjs` now read/update it with `JSON.parse` / `JSON.stringify` instead of regular expressions over `.ts` files.
- **Tour choreography cost:** the 5-act Auto-Explore tour now ticks at ~15 Hz (`setInterval`, 66 ms) with a matching `lerp` factor of `0.24`, cutting React re-renders during the tour by ~75% while the WebGL canvas keeps its own full-rate frame loop.
- **Frame-loop teardown:** `requestAnimationFrame` and `setTimeout` handles are tracked separately in `BlackHoleCanvas`, so cancellation can no longer mix the two APIs.
- **Telemetry honesty:** `telemetry.activeParticles` now reports the real drawn star count instead of a synthetic estimate.
- **Keyboard:** `Space` no longer hijacks pause while a button, link, or select control has focus.
- **Routing:** `/about` is resolved before the `?g=&s=&l=` deep-link shortcut, and that shortcut now only applies to the root path.

### Removed
- Preview-environment leftovers: `metadata.json`, `bun.lock`, the `copy-unbundled-src-assets` Vite plugin, and the `DISABLE_HMR` server/watch overrides.

## [1.0.0] - 2026-12-12

### Added
- **Exhibition Platform:** English-first (`LTR`) open-source web laboratory with single-click Globe toggle to Arabic (`RTL`) and unified Pure Obsidian design system.
- **Lab 01 — Relativistic Black Hole:** Real-time Three.js + custom GLSL raymarched 3D simulation with Doppler-beamed accretion disk, Einstein gravitational lensing, polar jets, slingshot star launching, 5-act Auto-Explore tour, adaptive FPS quality guard, and off-screen visibility pausing. Audio is limited to **non-musical interactive physics sound effects** (procedural Web Audio foley — no music, no melodies, no pitched chimes).
- **Season 01 Catalog:** searchable 30-experiment release index — Day 01 live, Days 02–30 scheduled — with track filtering, `/` keyboard shortcut, and direct deep-linking (`/lab/:id`, `/about`).
- **Universal HTML Stage:** Isolated iframe host (`sandbox`, `referrerPolicy="no-referrer"`) for standalone single-file HTML experiments with offline HTML download.
- **Release Governance & Security:** Automated `npm run verify:governance` gate, `npm run activate:lab`, GitHub Actions CI, `CODEOWNERS`, Cloudflare Pages edge security headers (`public/_headers`), and `SECURITY.md`.
