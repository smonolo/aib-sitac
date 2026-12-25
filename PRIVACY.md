# Privacy Policy — AIB SITAC

**Last updated:** 26 December 2026

AIB SITAC is an independent, unofficial web app for tactical wildfire (incendio boschivo) situation maps. It is open to anyone and is **not** affiliated with Protezione Civile, Vigili del Fuoco, Regione Lombardia, or any other public institution.

Hosted policy URL: [aib.smnl.dev/sitac/privacy](https://aib.smnl.dev/sitac/privacy)

## Summary

- Incident metadata and the append-only event log (marks) are stored in a **PostgreSQL database** operated for this product when you create or join a room.
- The **home interventi list** (and the list API) is **public**: each room includes title, creation date (`Europe/Rome`), optional creator display name (`createdBy`), and whether it is password-protected. Map center/zoom for protected rooms are **not** exposed on the list (only after unlock). Opening a room and seeing map marks still requires the link and, if set, the password.
- To prevent abuse, the API keeps visitors' IP addresses in memory for about a day to count requests. They are not written to the database.
- Rooms made without an account are deleted automatically after 7 days, or after 24 hours if they never had a mark. Rooms of an account stay until the room or the account is deleted.
- **Accounts are optional.** An account stores the email, the full name (if set), a password hash, and the creation and last sign-in dates. The email is not public and is not used to send messages. The service operator can see the email, name and rooms of accounts.
- Deleting an account from its settings also deletes all its rooms. Marks added to other people's rooms stay, with the name used at the time.
- **No analytics SDK** is included by default.
- Display name (profile on home/map; filled from the account's full name when signed in) is stored in browser `localStorage` and, when you add or remove a mark, is copied onto that event in the room timeline.
- Theme preference (`system` / `light` / `dark`) is stored in browser `localStorage` when you change it from the default (system).
- Loading the map fetches raster tiles from Humanitarian OSM / openstreetmap.fr; that provider may see your IP and the tile coordinates you request.
- After unlocking a protected room, the password is kept in browser `sessionStorage` for that room (cleared when the browser session ends); it is never put in the URL.
- Guida, Privacy, and Termini in the app open on the marketing site ([aib.smnl.dev/sitac](https://aib.smnl.dev/sitac)); the app has no in-app copies of those pages.

## Data processed

| Data                                                                   | Where                       | Why                                                                                         |
| ---------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------- |
| Title, created date, optional creator, “protected” flag (list API)     | Database (+ public API)     | Discover and open rooms from home                                                           |
| Map center and initial zoom                                            | Database (authorized get)   | Open rooms without marks at the right view; redacted on public list when password-protected |
| Password hash (optional)                                               | Database                    | Protect edit/view access                                                                    |
| Map events (geometry, symbols, notes, timestamps, optional actor name) | Database                    | Collaborative SITAC + timeline replay                                                       |
| Optional display name (home/map profile)                               | Browser `localStorage`      | Creator on new rooms + label on marks                                                       |
| Room creator key (random; only its hash is in the database)            | Browser `localStorage`      | Let the creator rename an open room or set its password                                     |
| Optional account: email, full name, password hash, dates               | Database                    | Sign in and keep your own rooms                                                             |
| Session cookie (HttpOnly, 30 days; only its hash is in the database)   | Browser, only after sign-in | Stay signed in                                                                              |
| Visitor IP address                                                     | API memory only             | Limit abuse                                                                                 |
| Theme preference (system / light / dark)                               | Browser `localStorage`      | Remember UI theme                                                                           |
| Map tile requests (zoom/x/y)                                           | HOT OSM tile servers        | Render the map background                                                                   |
| Room password after unlock                                             | Browser `sessionStorage`    | Re-open the room in the same session                                                        |

## Access & room passwords

- Open rooms (no password): anyone can find them in the home list, view and edit the map; only the account that created the room, or the browser if it was made without one, can rename it or set a password; live updates use Server-Sent Events. If a password is added later, open SSE clients are disconnected and must unlock again.
- Protected rooms: the UI first calls a public gate (`hasPassphrase` only, same flag as the home list), then opens the map shell with an unclosable password dialog and makes **no** incident/event/SSE requests until unlock succeeds. Every read/write (incident get, events list/append, SSE connect) requires the password via `X-Passphrase` only (never in the URL). The API stores a salted scrypt hash, not the password itself. Wrong-password attempts are rate-limited. Minimum length is 4 characters when set. Changing or removing the password disconnects live listeners for that room.
- Rooms of an account: only that account can rename them, change or remove the password, or delete them. Knowing the room password is not enough.
- After unlock, the password stays in `sessionStorage` for that room until the browser session ends.
- Optional display name stays in `localStorage`; when you create a room it may be stored as `createdBy`, and when you mark the map it is copied onto that event as `actorLabel`.
- Theme preference stays in `localStorage` under `aib-sitac-theme` when set; clearing site data resets it to system.

## Sharing & exports

GeoJSON / PNG exports and shared links leave the app under the rules of the tools you use next (chat, email, files).

## Contact

[stefano@smnl.dev](mailto:stefano@smnl.dev) · [smnl.dev](https://smnl.dev)
