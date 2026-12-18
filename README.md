# pg x-ray

See what every SQL statement does **inside** Postgres: the 8 KB heap page, each
tuple's `xmin`/`xmax`, HOT chains, btree index entries, the visibility map, and the
exact WAL records it wrote.

Built for learning. Runs entirely on your machine against a throwaway Postgres 17
cluster in `./.pgdata`.

## Run it

```bash
brew install postgresql@17   # once; includes pageinspect, pg_walinspect, pg_visibility
npm start                    # sets everything up on first run, then opens http://localhost:5173
```

That's it. `npm start` installs dependencies, creates a private Postgres cluster in
`./.pgdata` (127.0.0.1:54329) on the first run, starts it, runs the API (:3001) and
UI (:5173) and opens your browser. Start with the **Tour**: 11 short lessons, one click each.

Stop the app with Ctrl+C; stop Postgres with `npm run db:stop`.
Reset the table any time with the **reset table** button or `npm run db:seed`.
Poke around directly with `scripts/db.sh psql`.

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
- **Each run gets a fresh connection.** A stray `BEGIN` or failed transaction is rolled
  back when the session closes, so it can never leak into the next run.

Cluster settings (see `scripts/db.sh`):

- `wal_log_hints = on`: hint-bit changes are WAL-logged, so a plain `SELECT` can write WAL.
- `wal_writer_delay = 20ms`: WAL is flushed quickly, so it can be read straight after a statement.
- `wal_level = logical`: ready for when you want to explore logical decoding / CDC next.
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
scripts/db.sh      project-local Postgres cluster (init/start/stop/seed/psql/destroy)
db/seed.sql        extensions + demo `users` table
shared/types.ts    API contract shared by server and UI
server/            Express API: /api/snapshot, /api/run, /api/reset, /api/presets
src/               React UI
```

> The API executes any SQL you type as a superuser. It only listens on 127.0.0.1;
> don't expose it.
