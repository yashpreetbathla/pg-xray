# pg x-ray

**▶ Live demo: [pg-xray.yashpreetbathla.com](https://pg-xray.yashpreetbathla.com/)**, runs entirely in your browser, nothing to install.

![Adding a row: linus is in the memory copy of the table, but not in the table file on disk yet](docs/journey-insert.jpg)

See what every SQL statement does **inside** Postgres: the 8 KB heap page, each
tuple's `xmin`/`xmax`, HOT chains, btree index entries, the visibility map, and the
exact WAL records it wrote.

Built for learning. A **real Postgres runs inside your browser tab** (via
[PGlite](https://pglite.dev), Postgres compiled to WebAssembly) and keeps its data in
IndexedDB. No server, no install, nothing to configure.

## Three ways in

- **Learn** (`#learn`) is a course of 18 short hand-drawn films, from "what is a table?" to replication. Each one
  stops a few times and hands you a real Postgres: guess, run the SQL, and the drawing is redrawn from the actual page.
- **Journeys** (the front page) follow one statement through Postgres, a step at a time: `INSERT`,
  `SELECT`, `UPDATE`, `DELETE`, `VACUUM`. Made for people who have never looked inside a database. Pull the plug halfway
  through an `INSERT` to see what survives.
- **The lab** (`#lab`) shows pages, tuples and WAL records in full, on a Postgres running in your browser.

Journeys are recordings of a real server: a
[patched PostgreSQL 17](postgres/) that reports a signal at each step, from the SQL arriving
to the page reaching disk. Each stop names the Postgres function that reported it.

### The course

![Changing an email: both indexes get a new entry, drawn from the real pages](docs/learn-index.jpg)

| Level | Lessons |
|---|---|
| From zero | The first words (memory, disk, bytes) · What a table really is · How to point at one row (keys) · What is a signpost? · How Postgres finds one row |
| How it works inside | All of it, or nothing (transactions) · Postgres never changes a row · The note before the change (WAL) · The desk and the shelf (shared buffers) |
| Many people at once | Who works in there? (processes) · Two people, one row (locks) · What can you see? (isolation) · When VACUUM can't keep up |
| Really ahead | How to read a plan (EXPLAIN) · How Postgres makes a plan · Three ways to join · Running out of numbers (wraparound) · Sending the notes away (replication) |

| Walk down a real B-tree | See what a checkpoint costs |
|---|---|
| ![The four pages Postgres reads to find one person in 200,000](docs/learn-tree.jpg) | ![The same update writes 176 bytes, or almost 6,000 right after a checkpoint](docs/learn-cost.jpg) |

No word is left unexplained: when a new one comes up, its meaning appears under the film, and every underlined word can be
tapped. All of them are in [one list](https://pg-xray.yashpreetbathla.com/#learn/words). There are more than 200 ready-made
commands, each with a sentence that says what it asks for.

Nothing in the films is made up: pages, addresses, transaction ids and plans were recorded from a real Postgres. Lessons
that need two connections or two servers replay a recording, because Postgres in the browser has only one. How they
are made is in [studio/](studio/).

### Follow your own SQL

This builds the patched Postgres on your machine first:

```bash
postgres/lab.sh build   # once, takes a few minutes
npm run live            # adds a "Your SQL" tab
npm run record          # re-records the journeys shipped with the site
```

`npm run live` runs whatever you type on that local server, so it only answers this page on localhost.

## Screenshots

**Journeys.** Pull the plug before the row is saved, and it's lost. Pull it after, and Postgres brings it back:

| The power goes out | Before it was saved | After it was saved |
|---|---|---|
| ![The power goes out and memory is wiped](docs/journey-plug.jpg) | ![linus is gone: there was no finished note on disk](docs/journey-lost.jpg) | ![linus is back: Postgres read the note on disk](docs/journey-back.jpg) |

A deleted row is crossed out, not erased:

![Deleting a row: grace is crossed out in the memory copy of the table](docs/journey-delete.jpg)

**The lab.** An `UPDATE` marks the old tuple dead and puts a new version on the same page:

![HOT update lesson: the old tuple is marked dead and a heap-only version lands on the same page](docs/hot-update.jpg)

| What the statement logged | After VACUUM |
|---|---|
| ![WAL records for an UPDATE](docs/wal-narrator.jpg) | ![VACUUM: dead tuples gone, line pointers unused or redirected, page all-visible](docs/vacuum.jpg) |

Light and dark themes (dark is the default; the toggle is in the top bar):

![VACUUM lesson in the light theme](docs/light-theme.jpg)

## Run it locally

```bash
npm install
npm start        # opens http://localhost:5173
```

In the lab, start with the **Tour**: 11 short lessons, one click each. Reset the table any time with
the **reset table** button. Only one tab can run the database at a time; a second tab
offers to take it over.

## Deploy

It's a static site: `npm run build` → `dist/`. Every push to `main` builds and publishes
to GitHub Pages via `.github/workflows/deploy.yml` (set *Settings → Pages → Source* to
**GitHub Actions** once).

## Architecture

Everything runs in one browser tab. There is no backend: GitHub Pages only serves static files,
and only one tab at a time can own the database (a Web Lock guards it).

```mermaid
flowchart TB
  UI["🖥️ React UI<br/>tour · page map · tuple cards · WAL stream · narrator"]
  ENG["⚙️ Engine (src/engine)<br/>run · snapshot · reset"]
  INS["🔍 Inspector (shared/inspect.ts)<br/>decodes raw pages, tuples and WAL"]
  PG[("🐘 Postgres 19 in WebAssembly (PGlite)<br/>users table + pageinspect · pg_walinspect · pg_visibility")]
  IDB[("💾 IndexedDB<br/>keeps your data between visits")]

  UI -- "1 · run(sql)" --> ENG
  ENG -- "2 · your SQL" --> PG
  ENG -- "3 · inspect before & after" --> INS
  INS -- "pageinspect / WAL queries" --> PG
  ENG -- "4 · before · after · WAL records" --> UI
  PG <-- "persists" --> IDB
```

What happens when you click **Run this step**:

```mermaid
sequenceDiagram
  autonumber
  actor You
  participant UI as React UI
  participant E as Engine
  participant PG as Postgres (WASM)
  You->>UI: Run this step
  UI->>E: run(sql)
  E->>PG: snapshot: page header, line pointers, tuples, index entries, VM bits, stats
  E->>PG: remember start LSN
  E->>PG: run your SQL
  E->>PG: ROLLBACK (never leak an open transaction)
  E->>PG: remember end LSN, then force a WAL flush
  E->>PG: read WAL records between the two LSNs
  E->>PG: snapshot again
  E-->>UI: before + after + WAL records
  UI->>UI: diff the two snapshots
  UI-->>You: animate the changes and explain each WAL record in plain English
```

The **diff** is the trick: the UI never guesses. It compares the raw page before and after the
statement, and narrates exactly the line pointers, tuples, index entries and WAL records
that changed.

## How it sees inside

| What you see        | Where it comes from |
|---------------------|---------------------|
| Page bytes, line pointers, tuples | `pageinspect`: `get_raw_page`, `page_header`, `heap_page_item_attrs` |
| Index entries       | `pageinspect`: `bt_page_stats`, `bt_page_items` |
| WAL records         | `pg_walinspect`: `pg_get_wal_records_info(start, end)` around each statement |
| all-visible / all-frozen | `pg_visibility`: `pg_visibility_map` |
| Is a tuple visible? | infomask hint bits + `pg_xact_status` (commit log) |
| Counters            | `pg_stat_user_tables` |

Two deliberate choices:

- **The inspector never `SELECT`s from the table.** Reading rows sets hint bits, and
  with `wal_log_hints = on` that writes WAL. Visibility is worked out from the raw
  infomask plus the commit log instead, so the inspector doesn't hide the effect you're
  trying to see.
- **Every run ends with a `ROLLBACK`.** PGlite is a single session, so a stray `BEGIN`
  or failed transaction can never leak into the next run.
- **WAL is force-flushed after each run.** PGlite has no background WAL writer and
  `pg_walinspect` only reads flushed WAL, so the engine emits a non-transactional
  `pg_logical_emit_message(..., flush => true)` and reads records up to the run's end LSN.

Settings (see `src/engine/engine.ts`):

- `wal_log_hints = on`: hint-bit changes are WAL-logged, so a plain `SELECT` can write WAL.
- The demo table has `fillfactor = 70` (room for HOT updates) and `autovacuum_enabled = false`
  (you decide when VACUUM runs).

## Things to try (in order)

1. **Insert a row.** A new line pointer and tuple at the *end* of the page (tuples grow
   down from the top, pointers grow up from the header). One `INSERT_LEAF` per index.
2. **HOT update.** `score` isn't indexed, so the new version lands on the same page,
   marked `heap-only`. The old one gets `HOT ↗`. **No index records in the WAL.**
3. **Update an indexed column.** Not HOT: a new tuple *and* a new entry in every index.
   Compare the WAL with step 2.
4. **Delete.** Only `xmax` is stamped. The bytes stay on the page.
5. **Update, then roll back.** The new version is written, then the transaction aborts:
   a tuple that's dead on arrival. Note the `ABORT` record.
6. **CHECKPOINT, then a plain SELECT.** The SELECT sets hint bits, and because it's the
   first change to the page since the checkpoint, it logs a full-page image
   (`FPI_FOR_HINT`). Reads can write WAL!
7. **VACUUM.** Dead tuples are pruned: line pointers become `redirect` (HOT chain heads)
   or `unused`, free space grows, dead index entries go, and the page is marked all-visible.
8. **VACUUM (FREEZE).** `xmin`s are frozen and the page becomes all-frozen.
9. **Insert 60 rows**, then **Update every row**. Watch HOT updates stop once the page
   is full and versions spill onto page 1.

## Layout

```
src/engine/        PGlite boot (IndexedDB, extensions, tab lock) + run/snapshot/reset
shared/inspect.ts  page / index / WAL / visibility inspector (pageinspect & friends)
shared/presets.ts  the statements behind each lesson
db/seed.sql        extensions + demo `users` table
src/               React UI
spike/             node script that runs every lesson headless against PGlite
```
