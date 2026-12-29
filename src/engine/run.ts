import type { PGlite } from "@electric-sql/pglite";
import { snapshot, walBetween } from "@shared/inspect";
import type { RunResult } from "@shared/types";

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

/** Run one statement and capture everything it did: pages before and after, and the WAL between. */
export async function runOn(db: PGlite, sqlIn: string): Promise<RunResult> {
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
}
