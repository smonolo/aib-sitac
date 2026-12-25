# AGENTS.md — AIB SITAC

Expo/React Native is **out of scope for v1**. This monorepo is a **website-first** tactical map: Next.js + NestJS + PostgreSQL. A future mobile app lives under `apps/mobile` with its **own** UI; share `packages/core` and the API only.

## Product constraints

- **Names.** The brand is **OpenAIB**; the products are **AIB Camera** and **AIB SITAC**, part of OpenAIB. “AIB” alone means only antincendio boschivo. Logo, colours and rules: [aib.smnl.dev/brand](https://aib.smnl.dev/brand); logo and icon files come from `../aib-site/brand/icons/`. Never rename the storage keys, package names, or the `aib_sitac` database schema.
- **Test version.** Not for managing real emergencies until the owner says otherwise. Keep the notice (`testNotice` / `testNoticeShort` in `apps/web/lib/i18n.ts`) on the home panel, on every map below the timeline, in **Informazioni**, and below exported PNGs (next to the OpenStreetMap credit, which must stay); it is not dismissible.
- **Public audience.** Anyone can open a room; the intended future users are operators / sala / squad leads. Never imply membership or institutional affiliation.
- **Unofficial.** No Protezione Civile / VVF / Regione logos or endorsement language.
- **Event-sourced marks.** Every change is an append-only event with a timestamp and optional `actorLabel` (display name from local profile; required before placing/removing/moving/editing marks). Deletes are tombstones (UI confirms before `delete_feature`). Moves re-`upsert_feature` the same `featureId` with translated geometry (Cursore → **Sposta** → drag → **Termina**; live only). Text marks can be edited in place (Cursore → **Modifica** → dialog → **Salva**; same `featureId`, updated `label`/`note`). Timeline scrubber = fold until `T` over **mark events** (`upsert_feature` / `delete_feature`) — one step per upsert/delete, labelled **Aggiunto** / **Spostato** / **Modificato** / **Rimosso**. Scrubbing writes `?step=N` (1-based) on the room URL; live clears it; **Copia link** copies the current URL including step. Legacy `named_snapshot` / `estimated` may exist in old rooms but are not exposed in the UI.
- **Link rooms (+ optional password).** Product copy uses **intervento/interventi** (API still says incident). Home is split 40/60 on **md+** (stacked on phones): a dark terrain panel (`components/home/HomePanel.tsx`: logo, tagline, test notice, Informazioni / theme / profile) and a page with the create form and the searchable, paginated list. Every room is public in the list; opening a protected room uses public `GET /incidents/:id/gate` (`hasPassphrase` only), then lands on the map shell with an unclosable password modal and **no** incident/events/SSE calls until unlock — tools/settings/export/timeline stay disabled; removing the modal in DevTools still cannot load or mutate without `X-Passphrase`. On the map, the left sidebar can rename the intervento and set/remove the password (`PATCH /incidents/:id`): a protected room needs its password, an open room needs `X-Owner-Key`, the random key returned once at creation, kept in `localStorage` and stored only as a SHA-256 hash. There is no delete endpoint. No org RBAC in v1. API: scrypt passphrase hashes on every get/list/append/SSE for protected rooms (`X-Passphrase` only; never query/URL); public list redacts map center/zoom when `hasPassphrase`; setting/changing/removing a password drops SSE subscribers for that room; UUID params, strict mark-event payloads (no client `ts`), body/rate/SSE caps; CORS allowlist (`aib-sitac.smnl.dev`, `sitac.aib.smnl.dev` + local Next) and the Cloudflare / private proxy ranges that identify the visitor (`common/client-ip.ts`, IPv6 counted per /64) are hardcoded. Single root `.env` (from `.env.example`) for Compose / API / web — never commit secrets.
- **Abuse limits** (`apps/api`): 5 new rooms per hour and 15 per day per visitor, 200 per day overall; 120 marks per minute and 3,000 per day per visitor; 2,000 changes per room; 16 kB per change; 500 MB of stored data (`common/capacity.ts`: new rooms stop at 80%, marks at 100%, reading always works). Rooms that never had a mark are deleted after 24 hours, checked hourly; other rooms never expire. The owner lists and deletes rooms with `npm run rooms`.
- **Camera family design system**, not Designers Italia / Titillium. Match AIB Camera app + `aib.smnl.dev/camera` tokens exactly:
  - **Light + dark** (system default; optional override in `localStorage` `aib-sitac-theme` = `system` | `light` | `dark`; boot script toggles `class="dark"` on `<html>`). Toggle in home panel and map sidebar.
  - Canvas `#F5F5F5` / inverse `#111111`, surface `#FFFFFF` / `#1A1A1A`, muted `#525252` / `#A3A3A3`, track + fg-inverted segmented controls, radii `12` / `16`. Use light tokens + `dark:` pairs (same as marketing site / Camera).
  - Primary actions = dark fill + light text in light mode, white fill + dark text in dark mode; secondary = muted gray fill; **min-height 52**, radius 16 — not brand-red CTAs. Brand `#AF2525` is identity/destructive accent only.
  - Interactions: `hover:opacity-70`, disabled `opacity-40`; list rows **min-height 52** with `px-3.5`; quiet chrome controls `min-h-9` + `rounded-aib-sm`, at least 44px on touch screens (`pointer-coarse:`). Keyboard focus = solid 2px outline in the foreground colour (set once in `globals.css`).
  - Typography: 28px bold titles (`tracking-[-0.4px]`), 15px body, 13px labels/nav, links = fg + underline + `hover:opacity-70`. Dates and times use Geist Mono (`font-mono`).
  - Web: shadcn primitives in `components/ui/*` restyled to these rules; dialogs go through `components/ui/app-dialog.tsx` (Escape, focus trap, backdrop); shared utilities (`.aib-link`, `.aib-quiet-btn`, `.aib-tool-btn*`) in `apps/web/app/globals.css`. Marketing layer reuses site `aib-*` classes like Camera.
- **Map marks:** annotation tools first (**Freccia** / **Forma** / **Testo**), then tactical point icons (not official NATO/PC symbology). Arrows render with a head; shapes are polygons; text marks open a dialog and show a label on the map. With **Cursore**, select a mark then **Sposta** (drag, then **Termina**), **Modifica** (text marks only), or **Elimina**. The selected mark gets a white ring, left out of exported PNGs. **Termina** stays disabled until the drawing has enough points; the undo icon beside it removes the last point; Escape cancels a drawing or a move. While viewing a past step the tools are disabled and the bottom bar becomes **Stai guardando il passato** + **Torna a ora**. Errors show on the map below the test notice, in Italian (`lib/error-message.ts`). Map room view has **no site navbar/footer**. Shell uses canvas as background; on **md+** sidebar and map sit in rounded elevated panels; on **mobile** the map is full-bleed and the sidebar is an off-canvas drawer (menu button top-left; selecting a tool closes it). Sidebar: logo → intervento title (+ lock if password-protected) → scrollable **Cursore** + mark tools → room actions + **Informazioni** (About modal → marketing Guida/Privacy/Termini) → profile + theme icon at the very bottom. Top floating timeline (stacks on narrow screens); bottom floating mark controls (safe-area aware). On open, the map fits all current marks once (those at `?step=N` when present); without marks it uses the incident center. Basemap = Humanitarian OSM (HOT) raster tiles, desaturated so marks stand out and slightly dimmed in dark mode, where lines and areas also get a light edge (`lib/map-basemap.ts`, `lib/map-layers.ts`); icons shrink when zoomed out; exported PNGs always use the light tone. Map labels are drawn in the browser with Geist: no external font server. Optional display name (local only; save / clear); copied onto new rooms as `createdBy` when set, and onto mark events as `actorLabel`. Wrong addresses, missing rooms and unexpected errors share one card (`components/MessagePage.tsx`) with a link home and, when it can help, **Riprova**. Home has no site navbar/footer: centered card over faint contour lines, with logo (vector mark in `lib/brand/mark.ts`, same as the site), **Cerca** / **Crea** tabs, About + theme toggle + profile (safe-area padding). **Informazioni** (and `/privacy` `/terms` redirects) always open the marketing site (`aib.smnl.dev/sitac/guide|privacy|terms`) — no in-app legal/guide pages.
- **ORM**: Drizzle (`apps/api/src/db`) against PostgreSQL via required `DATABASE_URL` (any DB name/host); tables live in schema `aib_sitac` (not `public`). Host-run API uses `.env` `DATABASE_URL` (`localhost`). Compose **api** uses `@db` by default (override with `API_DATABASE_URL` for external Postgres). Schema changes: edit `schema.ts`, run `npm run drizzle:generate --workspace=@aib-sitac/api`, commit `apps/api/drizzle/`. API applies pending migrations on startup (`ensureSchema`); DBs that already had the old bootstrap tables are baselined so `0000_init` is not re-run.
- **License.** Source-available, all rights reserved: see [LICENSE](./LICENSE). Never call the project open source, and do not change the license or its notices unless the owner asks.
- **i18n.** Italian only for now (no language switcher).

## Stack rules

- Domain logic in `packages/core` (no React, no Nest).
- Persistence only in `apps/api` + Postgres — not Next Route Handlers.
- MapLibre is client-only in `apps/web`.
- One `compose.yaml`; Dockerfiles per app (`apps/api/Dockerfile`, `apps/web/Dockerfile`). Run any subset of `db` / `api` / `web`. Typical prod: Vercel web + VM API + external Postgres; TLS on the host. Marketing at `aib.smnl.dev/sitac` (repo `../aib-site`).

## Commands

```bash
npm ci
cp .env.example .env
npm run dev:api
npm run dev:web
docker compose up -d db
npm run docker:up
npm run check
```

Tests use **Jest** (`jest` + `ts-jest`) in `packages/core`, `apps/api`, and `apps/web` (jsdom + Testing Library for UI).

## Docs and site sync

When behavior, UX, privacy, or release notes change, update what describes them before finishing:

1. This repo: `README.md`, `PRIVACY.md`, `TERMS.md`, `AGENTS.md`.
2. The public site, if `../aib-site` exists: `lib/sitac/copy.ts` (IT and EN) and `app/sitac/`. If it is missing, say so.

## Working rules

- **No code comments** (`//`, `/* */`, JSDoc, `#`, JSX), TODOs, or banners. Use clear names instead. Leave existing comments alone unless you are rewriting that code.
- **Format** with Prettier. Run `npm run check` (format, typecheck, tests) before finishing.
- **Keep it clean.** No dead code, duplicated helpers, speculative options, or needless dependencies. Do not refactor unrelated modules.
- **Security.** Never weaken password checks, rate limits, or the CORS allowlist. Passwords travel only in `X-Passphrase`, never in URLs or logs. The server enforces access; hiding UI is not access control.
- **Performance.** No N+1 queries, and keep list responses small.
- **Git.** Do not commit or push unless the owner asks. Use one-line, lowercase Conventional Commits. Never commit secrets.
- **Scope.** Do not scaffold Expo in `apps/mobile` until mobile work starts, and do not present SITAC as part of Coordinamento Operativo AIB.
