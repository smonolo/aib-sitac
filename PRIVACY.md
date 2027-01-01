# Privacy Policy — AIB SITAC

**Last updated:** 1 January 2027

AIB SITAC is an independent, unofficial web app for tactical wildfire (incendio boschivo) situation maps. It is open to anyone and is **not** affiliated with Protezione Civile, Vigili del Fuoco, Regione Lombardia, or any other public institution.

Hosted policy URL: [openaib.io/sitac/privacy](https://openaib.io/sitac/privacy)

## Summary

- Incident metadata and the append-only event log (marks) are stored in a **PostgreSQL database** operated for this product when you create or join a room.
- The **home interventi list** (and the list API) is **public**: each room includes title, creation date (`Europe/Rome`), the creator's name (`createdBy`), and whether it is password-protected. Map center/zoom for protected rooms are **not** exposed on the list (only after unlock). Opening a room and seeing map marks still requires the link and, if set, the password.
- To prevent abuse, the API keeps visitors' IP addresses in memory for about a day to count requests. They are not written to the database.
- Some alerts reach the service operator through **Discord**, an external service: requests for a new password, sign-ups that look suspicious, and unusually fast creation of accounts, rooms or marks. They contain only the reason and the internal code of the account or room, which only the service operator can connect to a person: never names, emails, titles, passwords or IP addresses.
- Rooms do not expire: they stay until the room or its account is deleted.
- **Creating a room requires an account**; opening one and drawing in it does not. An account stores the full name, the email, a password hash, and the dates of creation, last sign-in and email confirmation (set when a password link is used) and, if the service operator blocks the account, of the block. If you use Google to sign in, Google tells us your name, email and the code that identifies your Google account: we store that code, and your name and email if the account is new. We store no Google password or access token. The full name is public: it appears on the rooms you create and on the marks you add. The email is not public and is used to write to you only if you ask for a new password. The service operator can see the email, name and rooms of accounts, can correct the email and name, can block an account, and can rename a room, connect it to another account, or replace or remove its password. Existing room passwords cannot be read, but replacing one gives access to the room.
- Deleting an account from its settings also deletes all its rooms. Marks added to other people's rooms stay, with the name used at the time.
- **No analytics SDK** is included by default.
- Without an account, the name you type on the map is stored in browser `localStorage`. When you add, move, edit or remove a mark, that name, or your account's full name, is copied onto the event in the room timeline.
- Theme preference (`system` / `light` / `dark`) is stored in browser `localStorage` when you change it from the default (system).
- If you choose a language, it is stored for one year in the `aib-sitac-lang` cookie. Otherwise the browser's language is used.
- Loading the map fetches raster tiles from Humanitarian OSM / openstreetmap.fr; that provider may see your IP and the tile coordinates you request.
- After unlocking a protected room, the password is kept in browser `sessionStorage` for that room (cleared when the browser session ends); it is never put in the URL.
- Guida, Privacy, and Termini in the app open on the marketing site ([openaib.io/sitac](https://openaib.io/sitac)); the app has no in-app copies of those pages.

## Data processed

| Data                                                                                          | Where                           | Why                                                                                         |
| --------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------- |
| Title, created date, optional creator, “protected” flag (list API)                            | Database (+ public API)         | Discover and open rooms from home                                                           |
| Map center and initial zoom                                                                   | Database (authorized get)       | Open rooms without marks at the right view; redacted on public list when password-protected |
| Password hash (optional)                                                                      | Database                        | Protect edit/view access                                                                    |
| Map events (geometry, symbols, notes, timestamps, optional actor name)                        | Database                        | Collaborative SITAC + timeline replay                                                       |
| Name typed by guests on the map                                                               | Browser `localStorage`          | Label on their marks                                                                        |
| Creator key of older rooms made without an account (random; only its hash is in the database) | Browser `localStorage`          | Let the creator save the room to an account                                                 |
| Account: full name, email, password hash, Google account code if used, dates                  | Database                        | Sign in, manage your rooms, sign your marks                                                 |
| Session cookie (HttpOnly, 30 days; only its hash is in the database)                          | Browser, only after sign-in     | Stay signed in                                                                              |
| Google sign-in cookie (HttpOnly, 10 minutes) and page to return to                            | Browser, only if you use Google | Complete the sign-in safely                                                                 |
| Link to choose a new password (only its hash, valid 24 hours)                                 | Database                        | Recover access to the account                                                               |
| Alerts to the operator: reason and internal code of the account or room                       | Discord                         | Answer password requests, notice abuse                                                      |
| Database backups (every night, kept for 14 days)                                              | Cloudflare R2                   | Restore the data after a failure                                                            |
| Visitor IP address                                                                            | API memory only                 | Limit abuse                                                                                 |
| Theme preference (system / light / dark)                                                      | Browser `localStorage`          | Remember UI theme                                                                           |
| Chosen language (cookie, one year)                                                            | Browser, only if you change it  | Show the app in that language                                                               |
| Map tile requests (zoom/x/y)                                                                  | HOT OSM tile servers            | Render the map background                                                                   |
| Room password after unlock                                                                    | Browser `sessionStorage`        | Re-open the room in the same session                                                        |

## Access & room passwords

- Open rooms (no password): anyone can find them in the home list, view and edit the map; only the account that owns the room can rename it or set a password; live updates use Server-Sent Events. If a password is added later, open SSE clients are disconnected and must unlock again.
- Protected rooms: the UI first calls a public gate (`hasPassphrase` only, same flag as the home list), then opens the map shell with an unclosable password dialog and makes **no** incident/event/SSE requests until unlock succeeds. Every read/write (incident get, events list/append, SSE connect) requires the password via `X-Passphrase` only (never in the URL). The API stores a salted scrypt hash, not the password itself. Wrong-password attempts are rate-limited. Minimum length is 4 characters when set. Changing or removing the password disconnects live listeners for that room.
- Only the account that owns a room can rename it, change or remove its password, or delete it. Knowing the room password is not enough.
- After unlock, the password stays in `sessionStorage` for that room until the browser session ends.
- A guest's name stays in `localStorage`; when they mark the map it is copied onto that event as `actorLabel`. For signed-in users the server uses the account's full name.
- Theme preference stays in `localStorage` under `aib-sitac-theme` when set; clearing site data resets it to system.

## Sharing & exports

GeoJSON, PNG and mark history (TXT) exports and shared links leave the app under the rules of the tools you use next (chat, email, files). The mark history contains every change since the room was created, including removed marks, with its time, position, note and the name of whoever made it.

## Controller and legal bases

- The data controller is Stefano Monolo, who runs AIB SITAC as an independent project. The address to write to is at the bottom of the page.
- Accounts, rooms, marks and requests for a new password: the data is needed to provide the service you ask for (performance of a contract, Art. 6(1)(b) GDPR). An account cannot be created without an email and a password, or a Google account; opening a room and drawing does not need one.
- IP addresses, limits and abuse alerts: legitimate interest in keeping the service secure and available (Art. 6(1)(f) GDPR).
- Names on marks and in the history, including those of people without an account or who deleted it: legitimate interest in showing who made each change (Art. 6(1)(f) GDPR).
- Cookies and browser data are strictly technical, so consent is not needed. There is no advertising, profiling or automated decision with effects on you: a person reviews the alerts.

## Who receives the data

- Vercel hosts the web app and Oracle Cloud hosts the API server. Requests to the API, with the data they contain, pass through Cloudflare, which protects and forwards them. All three process technical data such as your IP address. Database backups are stored in Cloudflare R2.
- Google, only if you choose to sign in with it, learns that you are using AIB SITAC and handles the sign-in under its own [privacy policy](https://policies.google.com/privacy).
- Discord receives the alerts described above. The tile servers (HOT OSM / openstreetmap.fr) receive your IP address and the map area requested.
- Some of these providers may process data outside the European Union, including in the United States, under an adequacy decision or standard contractual clauses where the GDPR requires them.
- The title and creator of every room are visible to anyone, even with a password; marks and the names of whoever made them are visible to anyone only if there is no password. Data is not sold.

## How long data is kept

- Account: until you delete it. Rooms and marks: until the room or the account that owns it is deleted.
- Sessions: 30 days. Password links: 24 hours. IP addresses in the API's memory: about a day.
- Database backups: one every night, each deleted after 14 days. Deleted data can therefore stay in the backups for up to 14 more days.
- Discord alerts: no expiry. Once the account or room is deleted, from the backups too, the code they contain can no longer be connected to anyone.

## Your rights

You can ask to access, correct, delete, restrict or port your data, and object to processing based on legitimate interest, by writing to the address below. You can also change your name and password, and delete the account, from Settings; if your account is blocked, write to the address below instead. You can lodge a complaint with the Italian data protection authority (Garante) or the one in your country.

## Children

The app is not directed at children and does not knowingly collect their personal data.

## Contact

[stefano@smnl.dev](mailto:stefano@smnl.dev) · [smnl.dev](https://smnl.dev)
