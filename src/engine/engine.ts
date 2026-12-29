// In-browser engine: real Postgres (PGlite, compiled to WebAssembly), persisted in IndexedDB.
// Same contract as the old HTTP API (shared/types.ts), so the UI doesn't know the difference.
import { PGlite } from "@electric-sql/pglite";
import { pageinspect } from "@electric-sql/pglite/contrib/pageinspect";
import { pg_walinspect } from "@electric-sql/pglite/contrib/pg_walinspect";
import { pg_visibility } from "@electric-sql/pglite/contrib/pg_visibility";
import seedSql from "../../db/seed.sql?raw";
import { snapshot } from "@shared/inspect";
import { PRESETS } from "@shared/presets";
import type { Preset, RunResult, Snapshot } from "@shared/types";
import { runOn } from "./run";

const DATA_DIR = "idb://pg-xray";
const LOCK = "pg-xray-database";

/** Thrown when another tab owns the database. */
export const OPEN_ELSEWHERE = "OPEN_ELSEWHERE";
/** Fired on window when another tab takes the database over from this one. */
export const LOST_EVENT = "pg-xray:lost";

let booting: Promise<PGlite> | null = null;
let releaseLock: (() => void) | null = null;

/**
 * Only one tab may open the IndexedDB data directory at a time — two PGlite
 * instances on one directory can corrupt it. Hold a Web Lock for as long as the
 * database is open; `steal` lets the user move the session to this tab.
 */
function acquireLock(steal: boolean): Promise<boolean> {
  if (!("locks" in navigator)) return Promise.resolve(true);
  return new Promise((granted) => {
    navigator.locks
      .request(LOCK, steal ? { steal: true } : { ifAvailable: true }, (lock) => {
        if (!lock) {
          granted(false);
          return;
        }
        granted(true);
        return new Promise<void>((release) => {
          releaseLock = release;
        });
      })
      .catch(async () => {
        // Our lock was stolen by another tab: close our copy and tell the UI.
        releaseLock = null;
        const db = booting ? await booting.catch(() => null) : null;
        booting = null;
        await db?.close().catch(() => {});
        window.dispatchEvent(new Event(LOST_EVENT));
      });
  });
}

function boot(steal = false): Promise<PGlite> {
  booting ??= (async () => {
    if (!releaseLock && !(await acquireLock(steal))) throw new Error(OPEN_ELSEWHERE);
    const db = await PGlite.create({
      dataDir: DATA_DIR,
      relaxedDurability: true, // don't block each query on the IndexedDB write
      extensions: { pageinspect, pg_walinspect, pg_visibility },
      // hint-bit changes are WAL-logged, so the "SELECT writes WAL" lesson works
      postgresqlconf: ["wal_log_hints = on"],
    });
    const seeded = await db.query<{ ok: boolean }>(`SELECT to_regclass('public.users') IS NOT NULL AS ok`);
    const fresh = !seeded.rows[0]?.ok;
    if (fresh) await db.exec(seedSql);
    await db.query(`SELECT pg_stat_force_next_flush()`); // counters reflect the seed right away
    await db.query(`SELECT pg_stat_clear_snapshot()`);
    // Counters are only saved on a clean shutdown; a closed tab usually isn't one, so after
    // a reload pg_stat_user_tables can read 0 rows for a full table. Re-estimate them.
    const st = await db.query<{ live: number; pages: number }>(
      `SELECT coalesce(s.n_live_tup, 0)::int AS live, pg_relation_size('users')::int / 8192 AS pages
         FROM pg_class c LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid WHERE c.oid = 'users'::regclass`,
    );
    if (!fresh && st.rows[0] && st.rows[0].live === 0 && st.rows[0].pages > 0) {
      await db.exec(`ANALYZE users`);
      await db.query(`SELECT pg_stat_force_next_flush()`);
    }
    // Best effort clean shutdown so the counters survive the next reload.
    window.addEventListener("pagehide", () => void db.close().catch(() => {}), { once: true });
    return db;
  })().catch((e) => {
    booting = null; // allow a retry
    throw e;
  });
  return booting;
}

// PGlite is a single session: serialise our multi-query operations so a background
// refresh can never interleave with a run's before/after capture.
let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: (db: PGlite) => Promise<T>): Promise<T> {
  const next = queue.then(async () => fn(await boot()));
  queue = next.catch(() => undefined);
  return next;
}

export const engine = {
  /** Resolves once Postgres has booted in this tab. */
  ready: () => boot().then(() => undefined),

  /** Move the database to this tab (the other tab closes its copy). */
  takeOver: async () => {
    booting = null;
    await boot(true);
  },

  presets: async (): Promise<Preset[]> => PRESETS,

  snapshot: (): Promise<Snapshot> => exclusive((db) => snapshot(db)),

  reset: (): Promise<Snapshot> =>
    exclusive(async (db) => {
      await db.exec(`ROLLBACK`).catch(() => {});
      await db.exec(seedSql);
      await db.query(`SELECT pg_stat_force_next_flush()`);
      return snapshot(db);
    }),

  run: (sql: string): Promise<RunResult> => exclusive((db) => runOn(db, sql)),

  /** Nuclear option: drop the IndexedDB copy entirely (next boot re-seeds). */
  wipe: async () => {
    const db = booting ? await booting.catch(() => null) : null;
    await db?.close().catch(() => {});
    booting = null;
    releaseLock?.();
    releaseLock = null;
    await new Promise<void>((res) => {
      const req = indexedDB.deleteDatabase(`/pglite/pg-xray`);
      req.onsuccess = req.onerror = req.onblocked = () => res();
    });
  },
};
