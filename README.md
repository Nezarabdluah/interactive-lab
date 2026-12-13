<div align="center">

# Interactive Lab

**An open-source web exhibition of 30 real-time physics, space, engineering, and mathematical art simulations — Lab 01 (Three.js + GLSL 3D) is live today, with 29 more scheduled for daily release.**

[![CI](https://github.com/Nezarabdluah/interactive-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/Nezarabdluah/interactive-lab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B.svg)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-18181B?logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-18181B?logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Deploy on Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-Ready-18181B?logo=cloudflarepages&logoColor=F38020)](https://pages.cloudflare.com/)

[Explore Season 01](#season-01--30-day-release-index) · [Architecture](#architecture) · [Quick Start](#quick-start) · [Release Governance](#governed-automated-release-pipeline) · [Deploy](#deploy-on-cloudflare-pages)

</div>

---

## Overview

**Interactive Lab** is a permanent, open-source browser observatory crafted by **[Nezar](https://github.com/Nezarabdluah)**. Every experiment is designed to run smoothly straight in the browser with zero heavy dependencies, real-time tactile controls, and clean readable source code.

**Season 01 status:** the catalog is fully designed (30 experiments), and **Day 01 — the relativistic black hole — is live today** as a native **Three.js + GLSL** 3D simulation. The remaining **29 experiments are scheduled** and ship one per day as standalone HTML labs.

### Key Highlights

- **Lab 01 — Gargantua 3D Black Hole (Live):** Real-time **Three.js + custom GLSL general-relativity raymarching** engine featuring gravitational photon-geodesic bending, relativistic Doppler-beamed volumetric accretion disk, 360° orbital camera + presets, 3D orbiting stars with tidal disruption sparks & event-horizon occlusion, toggleable 3D Spacetime Curvature Funnel Grid, 5-act 3D orbital flight tour, and **opt-in non-musical interactive physics sound effects** (procedural Web Audio foley — no music, no melodies, no pitched chimes).
- **Universal HTML Experiment Stage:** Seamlessly hosts standalone single-file HTML experiments (`public/experiments/*.html`) inside an isolated full-bleed stage with one-click offline HTML download and source links.
- **Bilingual Experience (English First + Arabic RTL):** Defaults to English (`LTR`) with an instant single-click Globe switcher (`🌐 العربية` / `🌐 EN`) that flips layout direction and typography (`Plus Jakarta Sans` + `IBM Plex Sans Arabic` + `JetBrains Mono`).
- **Unified Obsidian Design System:** Pure Obsidian canvas (`#050507`), Neutral Graphite surfaces (`#0B0B0F` / `#121218`), specular hairline borders, and a disciplined Solar Amber (`#F59E0B`) accent.
- **Adaptive Performance Guard:** Automatic mobile/desktop pixel-ratio and particle scaling (`Auto / Lite / High`) to maintain smooth frame rates across phones and laptops.
- **Zero-Noise Public UI:** All creator capture tools (9:16 Reels / 16:9 framing, Cinema Mode, WebM recording, PNG snapshots, and local `.html` preview) stay completely hidden from visitors behind `Shift + S` or `?studio=1`.

---

## Season 01 — 30-Day Release Index

Interactive Lab releases one new open-source simulation per day into this permanent browser catalog.

| Day | Experiment | Track | Device Tier | Status |
| :-: | :--- | :--- | :--- | :---: |
| **01** | **Relativistic Black Hole** — Gravitational lensing, Doppler disk & slingshot orbits | Space & Earth | Cross-Platform | **Live** |
| **02** | **Light Bender Lab** — Real-time optical refraction, prisms & custom lenses | Physics & Optics | Cross-Platform | Scheduled |
| **03** | **Ferrofluid Lab** — Liquid metallic spikes reacting to magnetic fields | Physics & Optics | Cross-Platform | Scheduled |
| **04** | **Time Freeze Studio** — Pause, scrub, and sculpt motion frozen mid-air | Physics & Optics | Cross-Platform | Scheduled |
| **05** | **Element Sandbox** — Cellular-automata chemistry mixing sand, water & fire | Physics & Optics | Mobile First | Scheduled |
| **06** | **Interactive Solar System** — Planetary orbits, time scale & world inspection | Space & Earth | Cross-Platform | Scheduled |
| **07** | **Deep Ocean Explorer 3D** — Abyssal depths & bioluminescent currents in 3D | Space & Earth | Desktop 3D | Scheduled |
| **08** | **Algorithm Race 3D** — Sorting & pathfinding algorithms racing live in 3D | Engineering & 3D | Desktop 3D | Scheduled |
| **09** | **Bridge Engineer** — Truss builder & structural tension load testing | Engineering & 3D | Cross-Platform | Scheduled |
| **10** | **Chladni Cymatics** — Resonant acoustic frequencies sculpting sand geometry | Art & Geometry | Mobile First | Scheduled |
| **11** | **Fireworks City 3D** — Choreographed aerial bursts above a 3D skyline | Engineering & 3D | Desktop 3D | Scheduled |
| **12** | **Atom Playground** — Build atomic shells, protons, electrons & bonding | Physics & Optics | Cross-Platform | Scheduled |
| **13** | **Impossible Geometry Pro** — Interactive optical paradoxes & spatial illusions | Art & Geometry | Cross-Platform | Scheduled |
| **14** | **Orbit Lab** — N-body gravitational sandbox for planetary & binary orbits | Space & Earth | Cross-Platform | Scheduled |
| **15** | **Circuit Lab** — Wire logic gates, voltage sources & live current flow | Engineering & 3D | Cross-Platform | Scheduled |
| **16** | **Inside Earth** — Slice through crust, mantle & molten core with telemetry | Space & Earth | Cross-Platform | Scheduled |
| **17** | **Zakhrafa Kaleidoscope** — Radial symmetry brush for geometric ornamentation | Art & Geometry | Mobile First | Scheduled |
| **18** | **Hydraulic Physics Lab** — Pascal pressure transmission & piston mechanics | Engineering & 3D | Cross-Platform | Scheduled |
| **19** | **Gravity Flip** — Fast-paced directional gravity arcade challenge | Interactive Games | Mobile First | Scheduled |
| **20** | **Domino Master** — Physics chain-reaction domino path builder | Interactive Games | Cross-Platform | Scheduled |
| **21** | **Procedural World Generator** — Terrain biomes, elevation & oceans via noise | Space & Earth | Cross-Platform | Scheduled |
| **22** | **Laser Escape** — Reflect beams through precision mirrors to unlock puzzles | Interactive Games | Mobile First | Scheduled |
| **23** | **Core Defender** — 360-degree radial shield defense against orbital waves | Interactive Games | Mobile First | Scheduled |
| **24** | **Pixel City Studio** — Miniature city builder with dynamic lighting & traffic | Art & Geometry | Cross-Platform | Scheduled |
| **25** | **Robot Factory** — Assemble modular robotic arms & automate line sequences | Engineering & 3D | Cross-Platform | Scheduled |
| **26** | **Satisfying Lab** — Harmonic kinetic loops for tactile visual rhythm | Art & Geometry | Mobile First | Scheduled |
| **27** | **Neon Pulse** — Reactive light waves & rhythmic touch ripple propagation | Art & Geometry | Mobile First | Scheduled |
| **28** | **Room Studio** — Interactive interior playground with lighting & layouts | Engineering & 3D | Cross-Platform | Scheduled |
| **29** | **Zakhrafa Geometric Lab** — Procedural Islamic star polygons & tessellations | Art & Geometry | Cross-Platform | Scheduled |
| **30** | **Universe Explorer** — Seamless cosmic scale zoom from planets to clusters | Space & Earth | Cross-Platform | Scheduled |

---

## Architecture

Built with **React 19**, **TypeScript**, **Three.js (WebGL / GLSL)**, **Vite**, and **Tailwind CSS v4** following a clean feature-sliced structure:

```text
interactive-lab/
├── .github/
│   ├── CODEOWNERS                  # Owner approval gate (@Nezarabdluah) on all PRs
│   ├── dependabot.yml              # Weekly automated npm & GitHub Actions security updates
│   ├── ISSUE_TEMPLATE/             # Structured Bug Report & Experiment Proposal forms
│   ├── pull_request_template.md    # Release & Cloudflare preview checklist
│   └── workflows/ci.yml            # Governance Gate + TypeScript + Production Build CI
├── scripts/
│   ├── governance-check.mjs        # Automated secret, HTML safety, size & catalog verifier
│   └── activate-experiment.mjs     # Safe single-experiment catalog activator (JSON-native)
├── tests/
│   └── catalog-and-governance.test.mjs  # node:test regression suite (zero extra deps)
├── public/
│   ├── favicon.svg                 # Custom obsidian & solar-amber brand icon
│   ├── manifest.webmanifest        # Web App Manifest for home-screen install metadata
│   ├── og-cover.jpg                # Open Graph / Twitter card cover (served at /og-cover.jpg)
│   ├── robots.txt                  # Search engine crawler policy
│   ├── _headers                    # Cloudflare Pages edge security, CSP & cache headers
│   ├── _redirects                  # Cloudflare Pages SPA fallback routing
│   └── experiments/                # Standalone single-file HTML labs published daily
├── src/
│   ├── config/site.ts              # Brand metadata, GitHub URLs & verified open-source repos
│   ├── design-system/              # Reusable UI primitives (Button, SegmentedControl, ErrorBoundary)
│   ├── domain/
│   │   ├── experiments.ts          # Typed catalog API & shared domain types
│   │   └── experiments.catalog.json# Source of truth for all 30 Season 01 experiments
│   ├── experiments/
│   │   └── blackHole/              # Three.js + GLSL 3D Gargantua raymarching engine, cosmic audio & 5-act tour
│   ├── features/
│   │   ├── navigation/             # TopNav (3-zone header + Globe switcher) & SiteFooter
│   │   ├── gallery/                # Live interactive hero + searchable 30-lab exhibition index
│   │   ├── lab-shell/              # LabStage, ControlDrawer & HtmlExperimentStage
│   │   ├── about/                  # Open-source philosophy & verified GitHub portfolio
│   │   └── creator-studio/         # Hidden creator tools (Shift + S / ?studio=1)
│   ├── App.tsx                     # Root router, language persistence & studio state
│   └── index.css                   # Unified Obsidian design tokens & typography
├── CHANGELOG.md                    # Semantic Versioning release history
├── CODE_OF_CONDUCT.md              # Contributor Covenant v2.1
├── SECURITY.md                     # Isolation architecture & vulnerability reporting
├── CONTRIBUTING.md                 # Contribution & Conventional Commits guide
└── LICENSE                         # MIT License
```

---

## Quick Start

### Prerequisites
- **Node.js 22+** (see `.nvmrc`) and **npm**

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/Nezarabdluah/interactive-lab.git
cd interactive-lab

# 2. Install dependencies
npm install

# 3. Start the local dev server (http://localhost:3000)
npm run dev
```

### Verification & Production Build

```bash
# Run the full local release gate (governance + tests + typecheck + build)
npm run check

# Or run individual steps:
npm run verify:governance   # security & catalog gate
npm test                    # catalog + governance regression tests (node:test)
npm run typecheck           # TypeScript type checking (tsc --noEmit)
npm run build               # production build
```

---

## Governed Automated Release Pipeline

Interactive Lab enforces strict quality and security checks before any experiment goes live:

- **Pull-Request-Only Releases:** New experiments are promoted via Pull Requests (`release/<experiment-id>`) gated by `CODEOWNERS` (`@Nezarabdluah`) and Branch Protection.
- **Automated Security Gate (`npm run verify:governance`):** Scans every push and PR for accidental secret leaks, oversized payloads (>2 MB), unverified external script hosts, unsafe parent-frame access, and broken catalog paths.
- **Automated Regression Suite (`npm test`):** Dependency-free `node:test` checks that the catalog stays well-formed and bilingual, that the governance gate passes, and that `activate-experiment.mjs` rejects malformed ids and path-traversal attempts without mutating the catalog.
- **Sandboxed Runtime & Edge Headers:** Standalone HTML simulations execute inside an origin-isolated iframe (`sandbox="allow-scripts allow-pointer-lock allow-downloads"`, `referrerPolicy="no-referrer"`) paired with strict Cloudflare Pages headers (`public/_headers`).
- **Live Preview Before Go-Live:** Cloudflare Pages generates a preview URL for every Pull Request before merging to `main`.

See **[SECURITY.md](SECURITY.md)** for isolation details and vulnerability reporting.

---

## Deploy on Cloudflare Pages

This repository is pre-configured for zero-config deployment on **Cloudflare Pages** (unlimited static bandwidth on the free tier):

| Setting | Value |
| :--- | :--- |
| **Framework preset** | `Vite` |
| **Build command** | `npm run build` |
| **Build output directory** | `dist` |
| **Node.js version** | `22` |

SPA routing is handled automatically via `public/_redirects`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `/` | Focus experiment search in the Exhibition Gallery |
| `Space` | Pause / resume the active simulation |
| `M` | Toggle interactive physics sound effects (Lab 01) |
| `R` / `F` | Restart simulation / toggle Fullscreen (HTML Lab Stage) |
| `Shift + S` | Toggle private Creator Studio mode (framing, capture, local `.html` tester) |
| `H` | Toggle distraction-free Cinema Mode (inside Creator Studio) |

---

## More Open-Source Work by Nezar

Explore other open-source tools and repositories by **[@Nezarabdluah](https://github.com/Nezarabdluah)**:

- **[My-Programming-Workflow](https://github.com/Nezarabdluah/My-Programming-Workflow)** — A governance and operating system for AI coding agents controlling execution, context, verification, evidence, and project memory.
- **[scrapy-playwright-scraper](https://github.com/Nezarabdluah/scrapy-playwright-scraper)** — High-throughput web scraping architecture pairing Scrapy with headless Playwright browser automation.
- **[WaCloud-Sender](https://github.com/Nezarabdluah/WaCloud-Sender)** — Python utility for structured WhatsApp Cloud API messaging workflows and delivery automation.

---

## Contributing & License

Contributions, bug fixes, performance improvements, and new simulation ideas are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [CHANGELOG.md](CHANGELOG.md).

Released under the **[MIT License](LICENSE)** — free to inspect, learn from, fork, and build upon.
