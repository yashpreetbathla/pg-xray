// A second Postgres just for the films: in memory, so it never touches the lab's saved table
// and works in any number of tabs.
import { PGlite } from "@electric-sql/pglite";
import { pg_buffercache } from "@electric-sql/pglite/contrib/pg_buffercache";
import { pageinspect } from "@electric-sql/pglite/contrib/pageinspect";
import { pg_visibility } from "@electric-sql/pglite/contrib/pg_visibility";
import { pg_walinspect } from "@electric-sql/pglite/contrib/pg_walinspect";
import { snapshot } from "@shared/inspect";
import type { RunResult, Snapshot } from "@shared/types";
import seedSql from "../../db/seed.sql?raw";
import { readSigns, rootOf, runAndLook, type Extra, type SignPage } from "./probe";

let booting: Promise<PGlite> | null = null;

function boot() {
  booting ??= PGlite.create({ extensions: { pageinspect, pg_walinspect, pg_visibility, pg_buffercache }, postgresqlconf: ["wal_log_hints = on"] }).catch((e) => {
    booting = null;
    throw e;
  });
  return booting;
}

let queue: Promise<unknown> = Promise.resolve();
function exclusive<T>(fn: (db: PGlite) => Promise<T>): Promise<T> {
  const next = queue.then(async () => fn(await boot()));
  queue = next.catch(() => undefined);
  return next;
}

export const live = {
  warm: () => void boot().catch(() => undefined),
  /** Back to the seed table, plus whatever this stop needs to have happened already. */
  prepare: (setup: string[]): Promise<Snapshot> =>
    exclusive(async (db) => {
      await db.exec("ROLLBACK").catch(() => {});
      await db.exec("RESET ALL");
      await db.exec("DISCARD TEMP");
      await db.exec("DROP TABLE IF EXISTS pets");
      await db.exec(seedSql);
      for (const sql of setup) await db.exec(sql);
      return snapshot(db);
    }),
  /** one page of an index; without a number, the root */
  signs: (index: string, blk?: number): Promise<SignPage> => exclusive(async (db) => readSigns(db, index, blk ?? (await rootOf(db, index)))),
  rowAt: (table: string, blk: number, slot: number): Promise<Record<string, unknown>> => exclusive(async (db) => (await db.query<Record<string, unknown>>(`SELECT * FROM ${table} WHERE ctid = $1::tid`, [`(${blk},${slot})`])).rows[0]),
  run: (sql: string, view: string): Promise<{ result: RunResult; extra: Extra }> => exclusive((db) => runAndLook(db, sql, view)),
};
