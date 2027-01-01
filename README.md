# AIB SITAC

Part of **[OpenAIB](https://openaib.io)**, together with [AIB Camera](https://github.com/smonolo/aib-camera).

Independent, unofficial **tactical situation map (SITAC)** for wildfires / **incendi boschivi**: draw symbols, areas, and arrows on a shared map, with every mark timestamped so you can scrub how the scenario developed.

**Test version** — not for managing real emergencies. Creating a room requires a free account; collaborating only needs the link. Rooms do not expire and can have a password.

**Open to anyone** — anyone can try it; it is not limited to a single organization.

**Not affiliated with** Protezione Civile, Vigili del Fuoco, Regione Lombardia, or any other public institution. Built by a volunteer ([smnl.dev](https://smnl.dev)).

UI: Italian and English · timestamps: `Europe/Rome`

App: [sitac.openaib.io](https://sitac.openaib.io) · Marketing: [openaib.io/sitac](https://openaib.io/sitac) ([Guida](https://openaib.io/sitac/guide) · [Privacy](https://openaib.io/sitac/privacy) · [Termini](https://openaib.io/sitac/terms))

## Features (v1)

- Create an **intervento** room (optional password); open rooms from the home page, a public list (title search + pagination, both kept in the address); protected rooms open the map shell with an unclosable password modal (no room data until unlock); rename / set or remove password from the map sidebar; share the link
- **Accounts** (full name, email, password, or Google): **I miei interventi** lists the rooms of the account to open, rename, protect or delete; the account menu in the header (your name) opens **Impostazioni** or signs out; **Impostazioni** shows the profile, with dialogs to change the full name or the password and to delete the account with all its rooms
- Anyone with the link can draw without an account, after typing a name. Rooms made before accounts were required can be saved to one from the browser that created them
- Rooms open framed on their current marks (or on the marks of the shared `?step=N`); rooms without marks open on the center saved at creation
- Curated symbol palette with Solar icons (hotspot, active front, burned area, water, lookout, posto di comando, vehicle, squad, road closed, wind, note) — unofficial, not institutional symbology
- **Cursore** mode to select marks; **Sposta** to drag-reposition then **Termina** (live only); **Modifica** to edit text-mark labels; draw **Freccia** / **Forma** / **Testo** (plus tactical symbols); soft-delete via tombstone events
- **Append-only event log** in PostgreSQL → every mark upsert/delete is an automatic timeline step (scrubber / ← → / `?step=N`), with the account name, or the name a guest typed, recorded as `actorLabel`; **Copia link** shares the current step when scrubbing
- Works on phone and desktop. All pages share one header, title style and footer, except the full-screen **map**. **Map** sidebar (drawer on mobile) = logo + intervento info + cursore/symbols + room actions + About + name + language and theme menus; floating timeline + mark controls. Guida / Privacy / Termini open on the marketing site (`openaib.io/sitac/…`); old `/privacy` and `/terms` app paths redirect there
- **Italian and English**, **light and dark** (both follow the browser by default; change them from the menus in the page footer or at the bottom of the map sidebar)
- Export **GeoJSON** and map **PNG** (the PNG carries the test-version notice and the OpenStreetMap credit in a strip below the map), or the full **mark history** as a text log: time, action, mark, position and author of every change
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
npm run dev:web            # Next on the host, forwards /api to NEXT_PUBLIC_API_URL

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
- Only accounts can create rooms, and only the account that owns a room can rename, protect or delete it
- Per visitor: 5 password requests per hour; per account, one alert every 6 hours
- Rooms are never deleted automatically

### Discord alerts

Set `DISCORD_WEBHOOK_URL` in `.env` (Discord: channel settings → Integrations → Webhooks → Copy webhook URL) and restart the API. Alerts contain no names, emails or titles, only internal IDs with links that open the account or room in `/admin` (sign in as admin first). Use a private channel anyway, and keep the address secret: anyone who has it can post there. You are told about:

- requests for a new password
- 4 new rooms in 10 minutes from the same account or visitor, or 20 overall
- 100 mark changes in a minute from the same visitor or in the same room
- 3 new accounts in an hour from the same visitor
- new accounts with a disposable, placeholder or random-looking email

To check the webhook, open **Avvisi** in `/admin` and send a test of any alert: it arrives marked `[PROVA]`, and the page says whether Discord accepted it. Tests do not count towards the hourly limit of real alerts.

Alerts block nothing and are sent at most once an hour for the same burst. Without a webhook they are off, and password requests answer that the service is unavailable.

List or delete rooms by hand:

```bash
npm run rooms list
npm run rooms delete <id>
docker compose exec api node apps/api/dist/rooms.js list   # on the VM
```

`npm run rooms` acts on the database in `DATABASE_URL`, and deleting a room cannot be undone.

## Google sign-in

Optional: without these settings the button is hidden.

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), configure the consent screen: external audience, privacy policy `https://openaib.io/sitac/privacy`, terms `https://openaib.io/sitac/terms`, scopes `openid`, `email` and `profile`. Publish it, or only the test users you list can sign in.
2. Create an OAuth client of type **Web application** with these authorized redirect URIs: `https://sitac.openaib.io/login/google` and, for development, `http://localhost:3000/login/google`. Add the former domains too if they still serve the app.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the `.env` of the API and restart it. The web app needs no setting.

Someone whose email already has an account enters its password once to connect Google. Accounts created with Google have no password; a link from `/admin` adds one.

## Accounts and admin

Admins see an **Admin** link in the header. `/admin` looks like a missing page to everyone else. It shows users, rooms and storage, deletes users or rooms in batches, edits a room (its title, its password and the account it belongs to) and edits a user (full name and email) or blocks the account. It never shows a password or the contents of a protected room, but an admin who replaces a password can then open that room.

An admin needs an email listed in `ADMIN_EMAILS` (comma-separated, in `.env`) **and** an account confirmed with a link created on the server. Listing an email is not enough, because the app does not verify emails at sign-up. Those emails cannot be registered from the app.

```bash
npm run users link you@example.com
docker compose exec api node apps/api/dist/users.js link you@example.com   # on the VM
```

The command creates the account if needed and prints a one-time link, valid for 24 hours, to set its password. From `/admin`, **Crea link** does the same for any user.

Changing a user's email in `/admin` marks it as not confirmed and cancels any password link already created. The email of an admin cannot be changed there, and the emails in `ADMIN_EMAILS` cannot be given to another account.

To block an account, open it in `/admin` and tick **Blocca l’account**; untick it to unblock. A blocked account can only sign in and out: it cannot create or manage rooms, add marks, change its details or delete itself. Its rooms and marks stay, and admins cannot be blocked. Signed out, the same person can still draw as a guest in rooms they can open.

The app sends no email. When someone asks for a new password from the login page, you get a Discord alert: open the account from its link, create the password link in `/admin` and send it yourself, **only to the email of the account**, never to another address or chat.

Sessions are HttpOnly cookies on the API host, so the web app and the API must share the same registrable domain (`openaib.io`).

## Privacy notes

Intervento geometry and history live in your database. Password is optional; the home list (title, date, optional creator, protected flag) is public. See [PRIVACY.md](./PRIVACY.md) and [TERMS.md](./TERMS.md).

## License

The code is public for transparency, not for reuse. All rights reserved: see [LICENSE](./LICENSE). To report a problem, see [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md).
