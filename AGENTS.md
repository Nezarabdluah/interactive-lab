# AGENTS.md — QOR

Operating manual for any AI agent (or human) working in this repository.

> Full operational guide, brand identity spec, Cloudflare Pages Functions setup,
> corrected Vault release YAML, and the Phone/Laptop recording playbook live in
> **[`docs/QOR-SYSTEM-GUIDE.md`](docs/QOR-SYSTEM-GUIDE.md)** — read it right after
> this file in any new conversation.
>
> Private secrets, pipeline state, and session logs live in a **private companion
> repository** maintained by the owner (deliberately not named here). Ask the
> owner for access — it contains **`HANDOFF.md`** (state + next steps) and
> **`SESSION-LOG.md`** (full narrative). Read `HANDOFF.md` first when available.

## What this is

A public, open-source gallery of 30 interactive browser experiments (Season 01).
`001-black-hole` is a **native React/Three.js canvas**; `002`…`030` are **standalone
HTML files** served from `public/experiments/<id>/index.html`.

- Arabic-first UI with full English parity (`Language = 'ar' | 'en'`).
- Free forever hosting on **Cloudflare Pages** (unlimited bandwidth).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server on `:3000` |
| `npm run check` | **The gate**: governance → tests → typecheck → build |
| `npm run verify:governance` | Security + catalog checks only |
| `npm test` | Node built-in test runner (`tests/*.test.mjs`) |
| `npm run typecheck` | `tsc --noEmit` (also aliased as `npm run lint`) |
| `npm run build` | Production build → `dist/` |
| `npm run activate:lab -- <id>` | Flip one experiment to `live` + set its `htmlPath` |

Node version is pinned by `.nvmrc` (22). CI reads it via `actions/setup-node`.

## Repository layout

```
src/domain/experiments.catalog.json   ← source of truth: 30 records, bilingual copy, optional cover/videoUrl/releaseAt
src/domain/experiments.ts             ← types + selectors (does NOT get edited by activation)
functions/lab/[id].ts                 ← Cloudflare Pages Function: Dynamic Open Graph + preview cookie detection
functions/_preview-auth.ts            ← secret HttpOnly cookie issuer for authentic-URL draft recording
functions/preview-drafts/[id].ts      ← authenticated private Vault/KV draft server (404 to public)
public/studio-preview/index.html      ← CSP-isolated bridge for Local HTML Studio Preview
public/brand/*                        ← QOR Obsidian & Brushed Titanium brand assets
public/_headers                       ← Cloudflare Pages CSP (must use `!` detach on /experiments/* & /studio-preview*)
docs/QOR-SYSTEM-GUIDE.md              ← complete brand, architecture, Vault YAML, and recording playbook
scripts/activate-experiment.mjs       ← JSON.parse/JSON.stringify only, never regex
scripts/governance-check.mjs          ← the gate implementation (secrets, inline JS syntax, catalog, paths)
public/experiments/<id>/index.html    ← one folder per published experiment
tests/catalog-and-governance.test.mjs ← regression tests for catalog, CSP headers, bridge, brand & functions
```

**`activate:lab` rewrites `experiments.catalog.json` only** (sets `status: 'live'`
and `htmlPath: '/experiments/<id>/index.html'`). Commit that file, not `experiments.ts`.

## Governance rules (enforced, do not weaken)

- Catalog must stay a valid JSON array of **exactly 30** records.
- Every record: unique `id`/`day`, bilingual EN+AR copy, known `track`/`platform`/`status`.
- `001-black-hole` must always be `live` and must **never** declare an `htmlPath`.
- Every other `live` record **must** declare a verified `htmlPath`.
- Published HTML: lowercase ASCII paths only, ≤ 2 MB, no secret leaks, no `http://`
  scripts, external scripts only from the allow-listed CDNs.

> **Decision (PR #6):** the original v1 assertion "exactly one live experiment"
> was relaxed. Season 01 publishes one experiment per day, so multiple records are
> `live` simultaneously. The app already supports this (`ExhibitionGallery` filters
> and counts `status === 'live'`; `App.tsx` routes `/lab/<id>`).

## Branch protection on `main`

- Pull request required, **1 approving review from CODEOWNERS**, status check
  `Governance & Build Gate` must pass, force-push blocked.
- `enforce_admins: false` — deliberate: GitHub forbids a PR author from approving
  their own PR, so the owner merges via **bypass**, not via self-approval.
- Direct pushes to `main` are impossible. Use a branch + PR.

## Release pipeline (Vault → Public)

```
private vault                        public repo
─────────────────────                ──────────────────────────────
drafts/<id>.html
   │ copy to
ready-to-publish/<id>.html
   │ push to main  ───────────────►  .github/workflows/publish-to-public.yml
                                        1. validates id + exactly ONE file per run
                                        2. copies to public/experiments/<id>/index.html
                                        3. npm run activate:lab -- <id>
                                        4. npm run check   (4 gates)
                                        5. pushes release/<id> + opens "Release: <id>" PR
                                     you review the PR → merge → Cloudflare Pages deploys
```

**One file per release.** The workflow hard-fails if a push touches more than one
`ready-to-publish/*.html`.

The release workflow needs a fine-grained PAT stored as a repository secret in
the private vault, scoped to **this** repository with **Contents: Read and
write** + **Pull requests: Read and write**. Its name and value exist only in
the private vault.

## Cloudflare

| Item | Value |
| --- | --- |
| Account ID | held in the private vault — not published here |
| Live site | **https://qor-lab.pages.dev** |
| Pages project | `qor-lab` (production branch `main`) |
| Source | GitHub `Nezarabdluah/qor` @ `main` (renamed from `interactive-lab` 2026-12-15) |
| Build command | `npm run build` |
| Output directory | `dist` |
| MCP server | `cloudflare` (remote, `https://mcp.cloudflare.com/mcp`) |
| CLI | `cf` (global npm) — see `~/.config/opencode/AGENTS.md` |

Useful dashboard path: **Workers & Pages → `qor-lab` → Settings → Build**
(project URL is `/pages/view/<name>`, *not* `/pages/<name>` — the short form 404s).

> **Legacy:** the old project `interactive-lab` → `interactive-lab-842.pages.dev`
> was **deleted 2026-12-15** after `qor-lab` deployed successfully. The GitHub
> repository was renamed `interactive-lab` → `qor` (same repo id `1497340242`;
> old URLs redirect).

### Error `8000011` — how it was actually fixed

`POST …/pages/projects/<name>/source` failed with
`8000011 There is an internal issue with your Cloudflare Pages Git installation`
even though the **Cloudflare Workers and Pages** GitHub App was installed and all
IDs were correct (`owner_id 119766708`, repo id = the repository's numeric id).

Root cause: the Cloudflare **account** had no link to that GitHub App
installation. No API or CLI call can create it — the docs state plainly that
`cf` cannot link the installation or authorize GitHub. It is created only by the
dashboard flow: **Git account → "+ New GitHub connection"** inside the
*Connect to a repository* dialog, which completes an OAuth round-trip. After
that, `cf pages projects get` shows a `source` object and pushes to `main`
deploy automatically.

> Do **not** use Direct Upload to work around this — the docs warn
> *"You cannot switch to Git integration later."*

### MCP gotcha — do not remove

```jsonc
// ~/.config/opencode/opencode.jsonc → mcp.servers.cloudflare
"protocol": "legacy",   // server does NOT speak the 2026-07-28 revision
"pool": false,          // per-directory connection
"timeout": { "startup": 60000, "catalog": 60000 }
```

Without `protocol: "legacy"` OpenCode probes `server/discover`, the server hangs,
and the connection dies with `Request timed out` / `ECONNRESET`.

## Things that look like bugs but are intentional

- **`@types/node` v26 Dependabot PRs are closed on sight.** `.nvmrc` pins Node 22;
  v26 targets Node 24+ and breaks typecheck. Reopen only after `.nvmrc` moves.
- **No `mcp` key in `auth.json`.** MCP OAuth credentials live in the OpenCode
  database, not in `auth.json`.
- **`cf pages` subcommands are nested under `projects`.** There is no bare
  `cf pages create` / `cf pages source …`. Use `cf pages projects create`,
  `cf pages projects connect-source <name>`, `cf pages projects list`, etc.
  (verified on `cf` v0.15.0 — run `cf pages projects --help` for the full list).

## Conventions

- Commit messages: `feat(lab):`, `test(catalog):`, `chore(ci):`, `chore(deps):`.
- Experiment ids: `NNN-kebab-case` (3 digits, must match the catalog record).
- Never print secrets, tokens or OAuth URLs into committed files or logs.
