# AIB SITAC

Part of **[OpenAIB](https://aib.smnl.dev)**, together with [AIB Camera](https://github.com/smonolo/aib-camera).

Independent, unofficial **tactical situation map (SITAC)** for wildfires / **incendi boschivi**: draw symbols, areas, and arrows on a shared map, with every mark timestamped so you can scrub how the scenario developed.

**Test version** — not for managing real emergencies. Accounts are optional: rooms made without one last 7 days, rooms made with one do not expire. Any room can have a password.

**Open to anyone** — anyone can try it; it is not limited to a single organization.

**Not affiliated with** Protezione Civile, Vigili del Fuoco, Regione Lombardia, or any other public institution. Built by a volunteer ([smnl.dev](https://smnl.dev)).

UI: Italian · timestamps: `Europe/Rome`

App: [sitac.aib.smnl.dev](https://sitac.aib.smnl.dev) · Marketing: [aib.smnl.dev/sitac](https://aib.smnl.dev/sitac) ([Guida](https://aib.smnl.dev/sitac/guide) · [Privacy](https://aib.smnl.dev/sitac/privacy) · [Termini](https://aib.smnl.dev/sitac/terms))

## Features (v1)

- Create an **intervento** room (optional password); open rooms from the home list (title search + pagination); protected rooms open the map shell with an unclosable password modal (no room data until unlock); rename / set or remove password from the map sidebar; share the link
- Optional **accounts** (email + password): **I miei interventi** lists the rooms of the account to open, rename, protect or delete; **Impostazioni** sets the full name, changes the password, signs out or deletes the account with all its rooms
- A room made without an account can be saved to one, before it expires, from the browser that created it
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
- Per visitor: 5 new accounts per hour and 10 per day, 20 password attempts per 15 minutes; 100 new accounts per day overall
- Rooms made without an account are deleted after 7 days, or after 24 hours if they never had a mark. Rooms of an account do not expire
- Rooms made before accounts existed keep no expiry until an admin sets one
- A room of an account is managed only from that account. Without an account, an open room is managed from the browser that created it, a protected one with its password

List or delete rooms by hand:

```bash
npm run rooms list
npm run rooms delete <id>
docker compose exec api node apps/api/dist/rooms.js list   # on the VM
```

`npm run rooms` acts on the database in `DATABASE_URL`, and deleting a room cannot be undone.

## Accounts and admin

`/admin` is not linked anywhere and looks like a missing page to everyone else. It shows users, rooms and storage, and deletes users or rooms in batches; rooms from before accounts can be set to expire in 7 days. It never shows the contents of a protected room.

An admin needs an email listed in `ADMIN_EMAILS` (comma-separated, in `.env`) **and** an account confirmed with a link created on the server. Listing an email is not enough, because the app does not verify emails at sign-up. Those emails cannot be registered from the app.

```bash
npm run users link you@example.com
docker compose exec api node apps/api/dist/users.js link you@example.com   # on the VM
```

The command creates the account if needed and prints a one-time link, valid for 24 hours, to set its password. The app sends no email, so this is also how a forgotten password is recovered; from `/admin`, **Crea link** does the same for any user. Check who is asking before sharing a link.

Sessions are HttpOnly cookies on the API host, so the web app and the API must share the same registrable domain (`smnl.dev`).

## Privacy notes

Intervento geometry and history live in your database. Password is optional; the home list (title, date, optional creator, protected flag) is public. See [PRIVACY.md](./PRIVACY.md) and [TERMS.md](./TERMS.md).

## License

The code is public for transparency, not for reuse. All rights reserved: see [LICENSE](./LICENSE). To report a problem, see [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md).
