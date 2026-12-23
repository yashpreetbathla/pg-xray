# The Postgres behind PG X-Ray

PostgreSQL 17 with a signal at every step a statement takes, from the SQL text arriving to the
page reaching disk. PG X-Ray turns the signals into a story a beginner can follow.

The changes are one patch, [`pgxray.patch`](pgxray.patch), so you can read exactly what was added.

For learning only. Don't run it in production: with signals on, every buffer access and WAL record
becomes a file write.

## Run it

```bash
postgres/lab.sh build   # once: downloads PostgreSQL, applies the patch, compiles
npm run live            # starts it and opens the page
postgres/lab.sh stop
```

Building needs git, a C compiler, make, bison, flex and perl (macOS: the Xcode command line tools).
Tested on macOS.

## Signals

With `xray_signals = on` (superuser only, off by default), each step appends one tab-separated line
to `$PGDATA/pgxray.signals`:

```
microseconds  pid  process  signal  function  file:line  key=value ...
```

| Step | Signals |
|---|---|
| Understanding the SQL | `query.received` `query.parsed` `query.analyzed` `query.planned` `query.done` |
| Finding pages | `buffer.hit` `buffer.miss` `disk.read` `file.extended` |
| Reading rows | `scan.page` `index.searched` `tuple.fetched` |
| Changing rows | `xid.assigned` `tuple.placed` `tuple.superseded` `tuple.deleted` `buffer.dirtied` |
| Indexes | `index.inserted` `index.split` `index.cleaned` |
| The log | `wal.inserted` `wal.written` `wal.synced` |
| Finishing | `xact.committed` `xact.aborted` |
| Checkpoint | `checkpoint.started` `page.written` `file.synced` `checkpoint.done` |
| Vacuum | `vacuum.started` `page.pruned` `slots.reclaimed` `page.allvisible` `table.truncated` `vacuum.done` |

Storage signals skip the system catalogs. Relations are reported by relfilenode, and row contents
are never written.

## Adding a signal

```c
#include "utils/pgxray.h"

PGXRAY("tuple.locked", "xid=%u", xid);
PGXRAY_REL(relnumber, "tuple.locked", "rel=%u\tblk=%u", relnumber, blkno);  /* user tables only */
```

It is safe in critical sections and under LWLocks, but not while holding a spinlock.
The emitter is `src/backend/utils/misc/pgxray.c`; `grep -rn PGXRAY src` lists every call. After editing
`postgres/src`, update the patch from that folder with
`git add -N src && git diff HEAD -- src > ../pgxray.patch`, and run `postgres/lab.sh build` again.

## Why a patch and not an extension

Extensions, in C or in Rust, can only see what Postgres exposes as hooks. There is no hook for a
tuple landing on a page, a buffer turning dirty, or the WAL being synced, and those are the steps
worth showing.

PostgreSQL is released under the [PostgreSQL License](https://www.postgresql.org/about/licence/).
