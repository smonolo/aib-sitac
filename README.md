# AIB SITAC

Part of **[OpenAIB](https://aib.smnl.dev)**, together with [AIB Camera](https://github.com/smonolo/aib-camera).

Independent, unofficial **tactical situation map (SITAC)** for wildfires / **incendi boschivi**: draw symbols, areas, and arrows on a shared map, with every mark timestamped so you can scrub how the scenario developed.

**Test version** — not for managing real emergencies. There are no accounts: just the map features and an optional room password.

**Open to anyone** — anyone can try it; it is not limited to a single organization.

**Not affiliated with** Protezione Civile, Vigili del Fuoco, Regione Lombardia, or any other public institution. Built by a volunteer ([smnl.dev](https://smnl.dev)).

UI: Italian · timestamps: `Europe/Rome`

App: [sitac.aib.smnl.dev](https://sitac.aib.smnl.dev) · Marketing: [aib.smnl.dev/sitac](https://aib.smnl.dev/sitac) ([Guida](https://aib.smnl.dev/sitac/guide) · [Privacy](https://aib.smnl.dev/sitac/privacy) · [Termini](https://aib.smnl.dev/sitac/terms))

## Features (v1)

- Create an **intervento** room (optional password); open rooms from the home list (title search + pagination); protected rooms open the map shell with an unclosable password modal (no room data until unlock); rename / set or remove password from the map sidebar; share the link
- Rooms open framed on their current marks (or on the marks of the shared `?step=N`); rooms without marks open on the center saved at creation
- Curated symbol palette with Solar icons (hotspot, active front, burned area, water, lookout, posto di comando, vehicle, squad, road closed, wind, note) — unofficial, not institutional symbology
- **Cursore** mode to select marks; **Sposta** to drag-reposition then **Termina** (live only); **Modifica** to edit text-mark labels; draw **Freccia** / **Forma** / **Testo** (plus tactical symbols); soft-delete via tombstone events
- **Append-only event log** in PostgreSQL → every mark upsert/delete is an automatic timeline step (scrubber / ← → / `?step=N`), with the local profile name recorded as `actorLabel`; **Copia link** shares the current step when scrubbing
- Home + map: no site navbar/footer; works on phone and desktop. **Home** = dark terrain panel (About + theme + profile) beside the create form and the public list. **Map** sidebar (drawer on mobile) = logo + intervento info + cursore/symbols + room actions + About + profile/theme; floating timeline + mark controls. Guida / Privacy / Termini open on the marketing site (`aib.smnl.dev/sitac/…`); old `/privacy` and `/terms` app paths redirect there
- **Light and dark** UI (follows system by default; toggle on home and in the map sidebar)
- Export **GeoJSON** and map **PNG** (the PNG carries the test-version notice and the OpenStreetMap credit in a strip below the map)
- Realtime updates via SSE (password-protected rooms poll; SSE drops if a password is set/changed)
- Website first (`apps/web`); Nest API (`apps/api`); shared domain (`packages/core`); mobile slot reserved (`apps/mobile`)

## Stack

Next.js 16 · NestJS 11 · PostgreSQL 17 · Drizzle ORM · shadcn/ui · Solar Icons · MapLibre GL · TypeScript · Docker Compose

## Monorepo layout

| Path            | Role                                              |
| --------------- | ------------------------------------------------- |
| `apps/web`      | Next.js map UI                                    |
| `apps/api`      | NestJS HTTP + SSE                                 |
| `apps/mobile`   | Reserved for a future Expo app                    |
| `packages/core` | Event types, fold/replay, symbols, GeoJSON export |

## Setup

```bash
cp .env.example .env
npm ci
```

All config is the root `.env` (gitignored). Each app has its own Dockerfile (`apps/api`, `apps/web`). `compose.yaml` has services `db`, `api`, `web` — start any subset.

## Local development

```bash
docker compose up -d db    # Postgres
npm run dev:api            # Nest on the host
npm run dev:web            # Next on the host

npm run docker:up          # or run db + api + web all in Docker
npm run docker:down
```

`DATABASE_URL` is for the API on the **host** (`localhost` in `.env.example`). Compose **api** ignores that and talks to the `db` service (`@db`) unless you set `API_DATABASE_URL` (e.g. external Postgres in production — then do not start `db`).

```bash
npm run check   # format, typecheck, tests
```

## Production

Same Compose file, pick what you need. This project typically:

- **Web** → Vercel project Root Directory `apps/web` (install/build in `apps/web/vercel.json` build `@aib-sitac/core` first). Set `NEXT_PUBLIC_API_URL` to the public API origin
- **API** → `docker compose up -d --build api` on the VM
- **DB** → external Postgres via `API_DATABASE_URL` (Compose api service; leave `db` off)
- **TLS** → whatever already runs on the VM (point it at `localhost:$API_PORT`)

CORS and the trusted Cloudflare / private proxy ranges are hardcoded in the API. Schema migrations live in `apps/api/drizzle/` and are applied on API startup (Drizzle Kit). Existing DBs that already have tables are baselined automatically so only new migrations run.

```bash
npm run db:generate   # after editing apps/api/src/db/schema.ts → apps/api/drizzle/
npm run db:migrate    # optional; API startup also migrates
```

## Abuse protection

- Per visitor: 5 new rooms per hour and 15 per day; 120 marks per minute and 3,000 per day
- Overall: 200 new rooms per day; new rooms pause at 400 MB of stored data and new marks at 500 MB, while reading keeps working
- Per room: 2,000 changes
- Rooms that never had a mark are deleted after 24 hours. Other rooms never expire
- Only the browser that created an open room can rename it or set its password

List or delete rooms by hand:

```bash
npm run rooms list
npm run rooms delete <id>
docker compose exec api node apps/api/dist/rooms.js list   # on the VM
```

`npm run rooms` acts on the database in `DATABASE_URL`, and deleting a room cannot be undone.

## Privacy notes

Intervento geometry and history live in your database. Password is optional; the home list (title, date, optional creator, protected flag) is public. See [PRIVACY.md](./PRIVACY.md) and [TERMS.md](./TERMS.md).

## License

The code is public for transparency, not for reuse. All rights reserved: see [LICENSE](./LICENSE). To report a problem, see [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md).
