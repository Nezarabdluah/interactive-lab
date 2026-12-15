# QOR — Unified System Guide, Brand Identity & Production Playbook

> **Living Handoff Document** — Read this alongside `AGENTS.md` at the start of any new session to have 100% context on QOR's brand system, architecture, Cloudflare Pages Functions, Vault automation, QA status, and YouTube/Facebook recording workflow.
> **Security rule:** This file lives in the public repository — never commit secrets, tokens, or private repository URLs here.

---

## 1. Brand Identity System (`QOR` — Obsidian & Brushed Titanium)

| Token / Asset | Value / Path | Usage |
| --- | --- | --- |
| **Canvas** | `#050507` (Pure Obsidian) | Primary background across web, video, and covers |
| **Surface** | `#0B0B0F` / `#121218` | Cards, navigation bars, drawers |
| **Borders** | `rgba(255,255,255,0.07–0.24)` | Specular titanium hairlines |
| **Primary Accent** | `#FAFAFA` / Brushed Titanium (`#E4E4E7` → `#FFFFFF`) | Primary CTAs, active controls, progress hairlines |
| **Live Indicator** | `#34D399` (Emerald dot, minimal) | Subtle live-status dot only |
| **3D Mark (256px / 512px)** | `public/brand/qor-mark.png`, `public/brand/qor-mark-512.png` | TopNav logo, Footer mark, PWA icons, YouTube/Facebook/GitHub Avatar |
| **Geometric Favicon** | `public/favicon.svg` | Crisp vector tab icon (< 2 KB) |
| **Wide Banner** | `public/brand/qor-banner.jpg` | `AboutPage` banner, YouTube Channel Banner, Facebook Cover |
| **16:9 Brand Card / Default OG** | `public/brand/qor-card.jpg`, `public/og-cover.jpg` (1200×630) | Open Graph fallback, GitHub Social Preview, 2-second Video Outro |

### Connecting Official Channels
Update `SITE_CONFIG.social.youtubeUrl` and `SITE_CONFIG.social.facebookUrl` in `src/config/site.ts` once the channels are live. Links automatically appear in `TopNav`, `ExhibitionGallery`, and `SiteFooter` when non-empty.

---

## 2. Core Architecture & Edge Security

### A. Cloudflare Pages `_headers` Detach Rule (Critical Invariant)
In Cloudflare Pages, `_headers` rules **accumulate** across matching paths. Without explicit `! Header-Name` detach lines, `/*`'s strict `script-src 'self'` header stacks onto `/experiments/*` and blocks inline scripts in standalone HTML simulations.

- `/*` enforces strict `script-src 'self'` (protects the main React app).
- `/experiments/*`, `/studio-preview`, and `/studio-preview/*` explicitly detach `! Content-Security-Policy` and `! Referrer-Policy` before setting the isolated experiment CSP (`script-src 'unsafe-inline' 'self' blob: ...`).

### B. Isolated Local HTML Studio Preview (`/studio-preview/index.html`)
- `HtmlExperimentStage.tsx` NEVER renders untrusted local HTML directly via `srcDoc` on the main page (which would inherit `/*`'s `script-src 'self'` CSP and break inline JS).
- Instead, it loads `public/studio-preview/index.html` and performs an origin-verified `postMessage` handshake (`renderId`-deduplicated).
- The bridge mounts an inner `<iframe srcdoc>` sandboxed **without** `allow-same-origin` (`allow-scripts allow-forms allow-pointer-lock allow-downloads allow-modals`), matching the exact security & CSP environment of published `/experiments/*`.
- Creator Studio stays hidden from public visitors (accessible only via `Shift + S` or `?studio=1`).

### C. Cloudflare Pages Functions (`functions/`)
1. **`functions/lab/[id].ts`** — Dynamic Open Graph + Preview Gate:
   - Rewrites `<title>`, `<meta name="description">`, `og:*`, `twitter:*`, and `<link rel="canonical">` per experiment using Cloudflare's `HTMLRewriter` so Facebook, WhatsApp, Telegram, and X show each experiment's real title, description, and `cover` thumbnail.
   - Preserves all strict `/*` security headers (`MAIN_SITE_SECURITY_HEADERS`).
   - When the owner's signed `qor_preview` cookie is valid, injects `<meta name="qor-preview-authorized" content="1" />` (with `Cache-Control: private, no-store`).
2. **`functions/_preview-auth.ts`** — Secret Preview Cookie Issuer:
   - `GET /_preview-auth?key=<STUDIO_PREVIEW_SECRET>&next=/lab/<id>` verifies the secret in constant time, sets a 14-day `HttpOnly; Secure; SameSite=Lax` HMAC-SHA256 cookie (`qor_preview`), and redirects cleanly to the real URL (zero query params in the address bar!).
   - Returns `404 Not Found` if unconfigured or invalid.
   - `GET /_preview-auth?logout=1` clears the cookie.
3. **`functions/preview-drafts/[id].ts`** — Private Draft Loader:
   - Verifies the `qor_preview` cookie (returns `404` otherwise).
   - Loads `drafts/<id>.html` (or `ready-to-publish/<id>.html`) from `STUDIO_DRAFTS_KV` (Cloudflare KV) or from the private GitHub Vault via `VAULT_GITHUB_REPO` + `VAULT_GITHUB_TOKEN`.
   - Serves the draft with `EXPERIMENT_SECURITY_HEADERS` and `Cache-Control: private, no-store`.

#### One-Time Cloudflare Pages Setup for Secret Preview Vault
In **Cloudflare Dashboard → Workers & Pages → `qor-lab` → Settings → Variables and Secrets** (Production):
- `STUDIO_PREVIEW_SECRET` *(Encrypted Secret)* — strong random passphrase (32+ chars).
- `VAULT_GITHUB_REPO` *(Encrypted/Text)* — your private vault repo (`owner/repo`).
- `VAULT_GITHUB_TOKEN` *(Encrypted Secret)* — fine-grained GitHub PAT with **Contents: Read-only** scoped strictly to the private vault repo.
*(Alternatively, bind a Cloudflare KV namespace named `STUDIO_DRAFTS_KV` and upload `drafts/<id>.html` keys.)*

### D. Catalog Optional Fields (`src/domain/experiments.catalog.json`)
Each experiment record supports optional growth metadata (all validated by `governance-check.mjs`):
- `cover`: e.g. `"/covers/012-atom-playground.jpg"` (shown in gallery, countdown card, and social Open Graph previews).
- `videoUrl`: e.g. `"https://youtube.com/shorts/..."` (adds a subtle "Video" link in the lab top bar).
- `releaseAt`: e.g. `"2026-12-20T15:00:00Z"` (shows a live countdown timer on `/lab/<id>` if someone arrives before launch!).

---

## 3. Corrected Vault → Public Release & Auto-Schedule Workflow

> **Important fixes vs. legacy Master Plan v3 YAML:**
> 1. Target repository updated to `Nezarabdluah/qor` (was `interactive-lab`).
> 2. Stages `src/domain/experiments.catalog.json` (was `src/domain/experiments.ts`).
> 3. Runs full `npm run check` (governance + tests + typecheck + build).
> 4. Regex supports 3–4 digit IDs (`^\d{3,4}-[a-z0-9-]+$`).

### Option A: Manual One-File Push (`ready-to-publish/<id>.html`)
Place this in the **private vault** at `.github/workflows/publish-to-public.yml`:

```yaml
name: Governed Publish to QOR (PR Only)

on:
  workflow_dispatch:
    inputs:
      experiment_id:
        description: 'Experiment ID (e.g. 002-light-bender-lab)'
        required: true
        type: string
      vault_file:
        description: 'File path in vault (e.g. drafts/002-light-bender-lab.html)'
        required: true
        type: string
  push:
    branches: [main]
    paths:
      - 'ready-to-publish/*.html'

permissions:
  contents: read

concurrency:
  group: vault-publish
  cancel-in-progress: false

jobs:
  promote-via-pr:
    name: Validate & Open Release PR
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Private Vault
        uses: actions/checkout@v4
        with:
          path: vault
          fetch-depth: 2

      - name: Resolve Target Experiment
        id: resolve
        env:
          EVENT_NAME: ${{ github.event_name }}
          INPUT_ID: ${{ inputs.experiment_id }}
          INPUT_FILE: ${{ inputs.vault_file }}
        run: |
          set -euo pipefail
          if [ "$EVENT_NAME" = "workflow_dispatch" ]; then
            EXP_ID="$INPUT_ID"
            VAULT_REL="$INPUT_FILE"
          else
            CHANGED=$(git -C vault diff --name-only --diff-filter=AM HEAD~1 HEAD -- 'ready-to-publish/*.html' || true)
            COUNT=$(printf '%s\n' "$CHANGED" | sed '/^$/d' | wc -l | tr -d ' ')
            if [ "$COUNT" -ne 1 ]; then
              echo "::error::Governance rule: push exactly ONE file to ready-to-publish/ per release (found $COUNT)."
              exit 1
            fi
            VAULT_REL=$(printf '%s\n' "$CHANGED" | sed '/^$/d' | head -n 1)
            EXP_ID=$(basename "$VAULT_REL" .html)
          fi

          if ! printf '%s' "$EXP_ID" | grep -Eq '^[0-9]{3,4}-[a-z0-9-]+$'; then
            echo "::error::Invalid experiment ID '$EXP_ID'."
            exit 1
          fi
          if ! printf '%s' "$VAULT_REL" | grep -Eq '^[a-zA-Z0-9._/-]+\.html$' || printf '%s' "$VAULT_REL" | grep -q '\.\.'; then
            echo "::error::Invalid vault file path '$VAULT_REL'."
            exit 1
          fi
          if [ ! -f "vault/$VAULT_REL" ]; then
            echo "::error::File not found in vault: $VAULT_REL"
            exit 1
          fi

          echo "experiment_id=$EXP_ID" >> "$GITHUB_OUTPUT"
          echo "vault_file=$VAULT_REL" >> "$GITHUB_OUTPUT"

      - name: Checkout Public QOR Repository
        uses: actions/checkout@v4
        with:
          repository: Nezarabdluah/qor
          token: ${{ secrets.PUBLIC_LAB_PR_TOKEN }}
          path: public-lab

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Stage Experiment & Activate Catalog
        env:
          EXP_ID: ${{ steps.resolve.outputs.experiment_id }}
          VAULT_REL: ${{ steps.resolve.outputs.vault_file }}
        run: |
          set -euo pipefail
          mkdir -p "public-lab/public/experiments/$EXP_ID"
          cp "vault/$VAULT_REL" "public-lab/public/experiments/$EXP_ID/index.html"
          cd public-lab
          npm ci
          npm run activate:lab -- "$EXP_ID"

      - name: Run Full 4-Gate Check
        working-directory: public-lab
        run: npm run check

      - name: Push Release Branch & Open PR
        env:
          GH_TOKEN: ${{ secrets.PUBLIC_LAB_PR_TOKEN }}
          EXP_ID: ${{ steps.resolve.outputs.experiment_id }}
        working-directory: public-lab
        run: |
          set -euo pipefail
          BRANCH="release/$EXP_ID"
          git config user.name "QOR Release Bot"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git checkout -B "$BRANCH"
          git add "public/experiments/$EXP_ID/index.html" "src/domain/experiments.catalog.json"
          if git diff --cached --quiet; then
            exit 0
          fi
          git commit -m "feat(lab): publish $EXP_ID"
          git push --force-with-lease origin "$BRANCH"
          EXISTING_PR=$(gh pr list --repo Nezarabdluah/qor --head "$BRANCH" --state open --json number --jq '.[0].number // empty')
          if [ -z "$EXISTING_PR" ]; then
            gh pr create \
              --repo Nezarabdluah/qor \
              --base main \
              --head "$BRANCH" \
              --reviewer Nezarabdluah \
              --title "Release: $EXP_ID" \
              --body "Automated governed release for \`$EXP_ID\`. Verify Cloudflare Pages preview and merge before scheduled video goes live."
          fi
```

### Option B: Syncing With Scheduled YouTube/Facebook Uploads (`release-schedule.json`)
Keep a `release-schedule.json` in the private vault mapping ISO dates (`YYYY-MM-DD`) to `experiment_id`s, and run a daily GitHub Actions `schedule` cron **2–4 hours before your scheduled video publish time** so the lab is ALWAYS live before viewers click the link in the video description!

---

## 4. Authentic Batch Recording & Scheduling Playbook (Phone + Laptop)

### Why You Should Record Yourself (Honest Engineering Note)
Showing your **real phone status bar + real Chrome address bar (`qor-lab.pages.dev/lab/<id>`) + real finger touches** is the single strongest authenticity signal on Reels/Shorts/Facebook. Automated headless browsers cannot replicate real human pacing, natural touch gestures, or your real phone status bar — so **you record on your phone & laptop**, while QOR handles the clean authentic URL, framing, safe-zone guides, and automatic sync!

### Pre-Recording Device Setup (Do Once Before Your Recording Week)
**On your Phone (9:16 Reels / YouTube Shorts):**
1. Turn ON **Do Not Disturb (عدم الإزعاج)** so zero WhatsApp/OTP notifications interrupt recordings.
2. Charge battery above **70%** and ensure stable Wi-Fi.
3. Enable **Show Taps (إظهار اللمسات)** in Android Developer Options so viewers see your live touch dot interacting with the physics.
4. Open Chrome with **1 clean tab only** (close all personal tabs).
5. Visit `https://qor-lab.pages.dev/_preview-auth?key=<YOUR_SECRET>` **once** — your phone is now authenticated for 14 days to open ANY draft at its exact clean URL `https://qor-lab.pages.dev/lab/<id>`!

**On your Laptop (16:9 YouTube / Facebook Horizontal):**
1. Create a dedicated Chrome profile named **QOR Record** (dark mode, bookmarks bar hidden, extensions disabled, 1 tab only).
2. Turn ON Windows **Do Not Disturb / Focus Assist** and hide desktop icons/cluttered taskbar.
3. Set browser zoom to **110%–125%** so `qor-lab.pages.dev/lab/<id>` stays crisp even for mobile YouTube viewers.
4. Visit `https://qor-lab.pages.dev/_preview-auth?key=<YOUR_SECRET>` **once**.
5. Record with **OBS Studio** (1920×1080, 60 fps, MP4/MKV, capturing browser window + audio).

### Per-Experiment 6-Minute Batch Formula (1 Lab → 3 Content Assets)
For each experiment `<id>`:
1. **Phone Take (9:16, 25–40s)** — Open `https://qor-lab.pages.dev/lab/<id>`:
   - **0–3s (Hook):** Start immediately on an explosive/moving visual action (never a static menu!).
   - **3–20s (Escalation):** Show 2–3 dramatic interactions / presets / mode switches with smooth finger gestures.
   - **20–35s (Payoff + Outro):** Peak visual moment → finish with 2-second **QOR Brand Card (`public/brand/qor-card.jpg`)**.
2. **Laptop Take (16:9, 45–90s)** — Open `https://qor-lab.pages.dev/lab/<id>`:
   - Show fuller controls, smooth 60fps desktop quality, and deeper physics scenarios (usable standalone on Facebook/YouTube AND compiled every 5–10 labs into a 8–12 min long-form YouTube showcase!).
3. **Cover Screenshot (16:9 PNG/JPG)** — Capture the most dramatic frame → save as `public/covers/<id>.jpg` (used in QOR Gallery + Dynamic Open Graph previews on Facebook/WhatsApp + YouTube Thumbnail base).

### UTM Tracking Links (Paste in Scheduled Descriptions / Pinned Comments)
- **YouTube Shorts / Video:** `https://qor-lab.pages.dev/lab/<id>?utm_source=youtube&utm_medium=video`
- **Facebook Reels / Post:** `https://qor-lab.pages.dev/lab/<id>?utm_source=facebook&utm_medium=reel`
*(Enable free cookie-less **Cloudflare Web Analytics** on `qor-lab` to compare YouTube vs. Facebook click-throughs and see which of the 5 tracks wins during your Pilot!)*

---

## 5. Current Handoff Status (What's Done vs. What's Next)

### Completed in This Upgrade
- Fixed Cloudflare Pages `public/_headers` CSP stacking (`! Content-Security-Policy` + `! Referrer-Policy` detach).
- Built isolated `/studio-preview/index.html` bridge + race-free `postMessage` handshake in `HtmlExperimentStage.tsx` (fixes blank buttons/canvas in Local HTML Studio Preview while keeping `/*` strict `script-src 'self'`).
- Restored strict `sandbox` (removed `allow-same-origin` from published experiments, added `allow-modals` + 9:16 Reels Safe-Zone guide + Cinema watermark + optional `videoUrl` link).
- Unified QOR Obsidian & Brushed Titanium brand system (`public/brand/qor-mark.png`, `qor-mark-512.png`, `qor-banner.jpg`, `qor-card.jpg`, crisp vector `public/favicon.svg`, 1200×630 `public/og-cover.jpg`, Obsidian-Titanium CSS/UI tokens).
- Upgraded UX: smart auto-language (`?lang=` → `localStorage` → `navigator.language`), Latest Drop spotlight in Hero, sleek `ScheduledLabStage` countdown/teaser page, removed public `Studio` button from `SiteFooter`.
- Added Cloudflare Pages Functions (`functions/lab/[id].ts`, `functions/_preview-auth.ts`, `functions/preview-drafts/[id].ts`) for Dynamic Open Graph cards and Secret Preview Vault at real `/lab/<id>` URLs.
- Hardened `scripts/governance-check.mjs` (inline JS syntax verification, `functions/` secret scan, catalog `cover`/`videoUrl`/`releaseAt` checks, unlinked HTML warnings) and expanded `tests/catalog-and-governance.test.mjs`.
- Fixed infinite recursion bug (`SEP=()=>SEP()`) in local draft `Atom Playground.html`.

### Remaining Owner / Next-Session Tasks
1. **Merge & Deploy this upgrade** via branch + PR to `main` so Cloudflare Pages builds `dist/` + `functions/`.
2. **Configure Secret Preview Vault env vars** in Cloudflare Dashboard (`STUDIO_PREVIEW_SECRET`, `VAULT_GITHUB_REPO`, `VAULT_GITHUB_TOKEN`) + enable free Cloudflare Web Analytics.
3. **Add official YouTube & Facebook URLs** in `src/config/site.ts` once channels are created.
4. **Clean up raw drafts before uploading to private Vault:**
   - Decide between `gravity-flip.html` and `gravity-flip (2).html`.
   - Bundle Three.js inline inside `Inside Earth .html` so `Offline HTML` works 100% offline.
   - Audit `createOscillator` audio across the 27 drafts against your sound policy before recording.
   - Remove or activate the unlinked `public/experiments/002-light-bender-lab/index.html` in the public repo.
   - Rename all 29 drafts in private `vault/drafts/` to exact `<id>.html` matching `src/domain/experiments.catalog.json`.
