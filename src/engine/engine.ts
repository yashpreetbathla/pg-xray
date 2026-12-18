// In-browser engine: real Postgres (PGlite, compiled to WebAssembly), persisted in IndexedDB.
// Same contract as the old HTTP API (shared/types.ts), so the UI doesn't know the difference.
import { PGlite } from "@electric-sql/pglite";
import { pageinspect } from "@electric-sql/pglite/contrib/pageinspect";
import { pg_walinspect } from "@electric-sql/pglite/contrib/pg_walinspect";
import { pg_visibility } from "@electric-sql/pglite/contrib/pg_visibility";
import seedSql from "../../db/seed.sql?raw";
import { snapshot, walBetween } from "@shared/inspect";
import { PRESETS } from "@shared/presets";
import type { Preset, RunResult, Snapshot } from "@shared/types";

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

const lsnNow = async (db: PGlite) =>
  (await db.query<{ l: string }>(`SELECT pg_current_wal_insert_lsn()::text AS l`)).rows[0].l;

/** Command tag of the last statement, e.g. "UPDATE" (PGlite doesn't return one). */
function commandOf(sql: string): string | undefined {
  const stmts = sql
    .replace(/--.*$/gm, "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  return stmts.at(-1)?.split(/\s+/)[0]?.toUpperCase();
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

  run: (sqlIn: string): Promise<RunResult> =>
    exclusive(async (db) => {
      const sql = sqlIn.trim();
      const before = await snapshot(db);
      const startLsn = await lsnNow(db);

      const t0 = performance.now();
      let error: string | undefined;
      let last: { rows: Record<string, unknown>[]; fields: { name: string }[]; affectedRows?: number } | undefined;
      try {
        const results = await db.exec(sql);
        last = results.at(-1) as typeof last;
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      const durationMs = Math.round((performance.now() - t0) * 10) / 10;

      // One shared session: never let a stray BEGIN (or a failed transaction) leak
      // into the next run. Outside a transaction this is a harmless no-op warning.
      await db.exec(`ROLLBACK`).catch(() => {});

      const endLsn = await lsnNow(db);
      // pg_walinspect only reads flushed WAL and PGlite has no background WAL writer.
      // A non-transactional logical message with flush=true pushes everything before
      // it to "disk"; we read strictly up to endLsn so the message itself never shows.
      await db.query(`SELECT pg_logical_emit_message(false, 'pg-xray', 'flush', true)`);
      await db.query(`SELECT pg_stat_force_next_flush()`);

      const records = await walBetween(db, startLsn, endLsn);
      const bytes = Number(
        (await db.query<{ b: string }>(`SELECT ($2::pg_lsn - $1::pg_lsn)::bigint::text AS b`, [startLsn, endLsn]))
          .rows[0].b,
      );
      const after = await snapshot(db);

      return {
        ok: !error,
        sql,
        error,
        command: error ? undefined : commandOf(sql),
        rowCount: last?.affectedRows ?? last?.rows?.length ?? null,
        fields: last?.fields?.map((f) => f.name),
        rows: last?.rows?.slice(0, 50),
        durationMs,
        wal: { startLsn, endLsn, bytes, records },
        before,
        after,
      };
    }),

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
