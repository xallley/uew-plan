# UEW plan

Personal class‑schedule PWA for **Wrocław University of Economics and Business (UEW)** students.
Data comes from the official timetable service **[plan.ue.wroc.pl](https://plan.ue.wroc.pl/)** (an *ATS4* system) via a built‑in scraper, is stored in a database, and is served to a fast, installable, offline‑capable React app.

```
web/      React + TypeScript + Vite + Tailwind  →  PWA (installable, offline)
server/   Node + Express + Knex  →  REST API + ATS4 scraper + daily sync
```

---

## Quick start — run the whole app locally

**Easiest (one process serves UI + API).** From the project root:

```bash
npm run setup     # installs deps, builds the web app, loads demo data (run once)
npm start         # → open http://localhost:4000
```

On Windows just double‑click **`setup.bat`**, then **`start.bat`** (it auto‑installs on first run and opens the browser). See **`DEMO_RU.md`** for a phone / university‑demo walkthrough.

**Dev mode with hot reload (two terminals):**

```bash
# terminal 1 — API on :4000
cd server && npm install
npx tsx src/seed/seed.ts      # load demo data (dev, no build needed)
npm run dev

# terminal 2 — web on :5173 (proxies /api → :4000)
cd web && npm install && npm run dev
```

Pick a faculty → program → year → group, and you're in. The demo dataset works offline; to pull **live data** from plan.ue.wroc.pl run `npm run sync` (see below).

---

## Using real data from plan.ue.wroc.pl

The scraper targets the ATS4 URL scheme this site uses: `plan.php?type=2&id=<group>` (type `2` = group, `10` = lecturer, `20` = room).

```bash
cd server
npm run sync          # discover all groups, fetch & parse every plan, store it
npm run sync 20       # same but limited to the first 20 groups (quick test)
```

Sync also runs **automatically every day at 04:00** while the server is up (configurable via `SYNC_CRON`, default satisfies the “≤ 24 h” requirement), and you can trigger it with `POST /api/sync`.

**How the recurring grid becomes dated lessons.** ATS4 publishes a *weekly* grid (day‑of‑week + time + odd/even week). The sync expands it into concrete dated `lessons` across the semester window set by `SEMESTER_START` / `SEMESTER_END` in `.env`.

**Heads‑up on the parser.** The parser (`server/src/scraper/ats4.ts`) is written against the standard ATS4 table layout and is unit‑tested against a fixture (`npm run verify` shows the checks). It could not be validated against the live HTML in the build environment because the page is a charset‑encoded frameset that the available fetcher strips. When you first run `npm run sync`, glance at the output — if a particular column (subject / lecturer / room) needs a tweak, the parsing rules are isolated and clearly commented in `parseAts4Plan()`. Faculty / program / year are **not** present in ATS4's flat group list, so scraped groups start with those fields blank (the demo seed fills them); enriching them from the ATS4 navigation tree is the one documented follow‑up.

---

## Production (PostgreSQL, per spec)

The same code runs on PostgreSQL — just set `DATABASE_URL`.

```bash
docker compose up -d            # starts postgres (+ redis)
cd server
DATABASE_URL=postgres://uew:uew@localhost:5432/uew_plan npm run init-db
DATABASE_URL=postgres://uew:uew@localhost:5432/uew_plan npm run sync
DATABASE_URL=postgres://uew:uew@localhost:5432/uew_plan npm start
```

Build the frontend with `cd web && npm run build` and serve `web/dist` behind HTTPS, proxying `/api` to the Node server (or set `VITE_API_BASE`).

---

## REST API

| Method | Path | Purpose |
| ------ | ---- | ------- |
| GET | `/api/meta` | last sync time + source |
| GET | `/api/faculties` | distinct faculties |
| GET | `/api/programs?faculty=` | programs in a faculty |
| GET | `/api/years?faculty=&specialization=` | years available |
| GET | `/api/groups?faculty=&specialization=&year=&mode=&q=` | filter / search groups |
| GET | `/api/groups/:id` | group details |
| GET | `/api/groups/:id/lessons?from=&to=&type=&day=` | lessons in a range |
| GET | `/api/groups/:id/ics?from=&to=` | iCalendar export |
| GET | `/api/lecturers?q=` · `/api/lecturers/:id/lessons` | lecturer search / schedule |
| GET | `/api/rooms?q=` · `/api/subjects?q=` | room / subject search |
| POST | `/api/sync` | trigger a sync |

---

## Database schema

`groups`, `subjects`, `lecturers`, `rooms`, `lessons`, plus a small `sync_meta`. Created automatically (`initDb`) and portable across SQLite and PostgreSQL via Knex. Matches the spec, with two pragmatic additions: `groups.mode` (full/part‑time) and ATS reference ids for reliable re‑sync, and a `lessons.dedupe_hash` unique key to prevent duplicates on re‑sync.

---

## Spec coverage

| Area | Status |
| ---- | ------ |
| Faculty / program / year / group / mode selection | ✅ |
| Day & week views, current date, **current‑lesson indicator** | ✅ |
| Course / room / lecturer / time / lesson‑type display | ✅ |
| Real ATS4 data + scraper + auto‑sync (≤ 24 h) | ✅ (parser may need live tuning — see above) |
| Search (subjects / lecturers / rooms / groups) + filters (day, type) | ✅ |
| Favorites (primary group, multiple groups, lecturers) persisted | ✅ (localStorage) |
| Responsive (phone / tablet / desktop) | ✅ |
| PWA: installable, standalone, custom icon + splash, HTTPS‑ready | ✅ |
| Offline (service worker + Cache API + localStorage) | ✅ (NetworkFirst API cache) |
| Export PDF / Excel / iCalendar | ✅ |
| Reminders 15 / 5 min before class | ✅ in‑app while open (background push needs a push service — noted) |
| Schedule‑change notification | ⚠️ partial (sync stores change metadata; surfacing a toast is a small add) |
| Stack: React/TS/Vite/Tailwind · Node/Express · PostgreSQL · Redis · Workbox | ✅ |

---

## Verifying the backend logic

```bash
cd server
npm install
npm run verify   # parser, weekly→dated expansion, repo, every endpoint, ICS export
```

All checks (parser, weekly→dated expansion, idempotent upserts, joins, type filter, search, ICS export) pass against an in‑memory Postgres.

---

## Troubleshooting

- **No prebuilt `better-sqlite3` for your Node version** (e.g. Node 25 / odd-numbered "Current" releases) or no C++ build tools: run the **in-memory demo** instead — `npm run demo:setup` then `npm run demo` (or double-click `demo.bat`). It uses a pure-JS database (`pg-mem`), needs no native build, and auto-loads the demo data. Or simply install **Node 20/22 LTS**.
- **`better-sqlite3` fails to install** (rare; needs a prebuilt binary or build tools): use the PostgreSQL path instead — `docker compose up -d` then run the server with `DATABASE_URL=postgres://uew:uew@localhost:5432/uew_plan`. No code changes needed.
- **App shows “Baza jest pusta”**: run `npm run seed` (demo data) or `npm run sync` (live data) in `server/`.
- **Live sync returns few/odd lessons**: the ATS4 page layout differs slightly from the parser's assumptions — adjust the clearly‑commented rules in `parseAts4Plan()` (`server/src/scraper/ats4.ts`).
