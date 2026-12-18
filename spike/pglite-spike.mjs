// Spike: can PG X-Ray run on PGlite (Postgres in WASM) instead of a real server?
// Runs every tour lesson and prints what pageinspect / pg_walinspect / stats show.
// Usage: node spike/pglite-spike.mjs
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { pageinspect } from "@electric-sql/pglite/contrib/pageinspect";
import { pg_walinspect } from "@electric-sql/pglite/contrib/pg_walinspect";
import { pg_visibility } from "@electric-sql/pglite/contrib/pg_visibility";

const LESSONS = [
  ["insert", "INSERT INTO users (id, name, email, score) VALUES (6, 'linus', 'linus@torvalds.dev', 60);"],
  ["hot-update", "UPDATE users SET score = score + 1 WHERE id = 1;"],
  ["indexed-update", "UPDATE users SET email = 'grace@navy.mil' WHERE id = 2;"],
  ["delete", "DELETE FROM users WHERE id = 3;"],
  ["rollback", "BEGIN; UPDATE users SET name = 'nobody' WHERE id = 4; ROLLBACK;"],
  ["checkpoint", "CHECKPOINT;"],
  ["select", "SELECT * FROM users;"],
  ["vacuum", "VACUUM users;"],
  ["freeze", "VACUUM (FREEZE) users;"],
  ["bulk", "INSERT INTO users SELECT g, 'user' || g, 'user' || g || '@x.dev', g FROM generate_series(100, 159) AS g;"],
  ["update-all", "UPDATE users SET score = score + 1;"],
];

const t0 = performance.now();
const db = await PGlite.create({
  extensions: { pageinspect, pg_walinspect, pg_visibility },
  postgresqlconf: ["wal_log_hints = on"],
});
console.log(`boot ${Math.round(performance.now() - t0)} ms`);

const one = async (sql, params) => (await db.query(sql, params)).rows[0];
for (const s of ["server_version", "wal_log_hints", "wal_level", "full_page_writes", "track_counts"]) {
  console.log(`  ${s} = ${(await one(`SELECT current_setting($1) AS v`, [s])).v}`);
}

await db.exec(await readFile(new URL("../db/seed.sql", import.meta.url), "utf8"));
console.log("seed ok\n");

const lsn = async () => (await one(`SELECT pg_current_wal_insert_lsn()::text AS l`)).l;
const flush = async () => (await one(`SELECT pg_current_wal_flush_lsn()::text AS l`)).l;

async function walBetween(a, b) {
  try {
    return (
      await db.query(
        `SELECT resource_manager || '/' || record_type AS rec, fpi_length, description
           FROM pg_get_wal_records_info($1::pg_lsn, $2::pg_lsn) ORDER BY start_lsn`,
        [a, b],
      )
    ).rows;
  } catch (e) {
    return `ERROR ${e.message}`;
  }
}

async function page() {
  const r = await db.query(
    `SELECT lp, lp_flags, t_xmin::text AS xmin, t_xmax::text AS xmax, t_infomask2
       FROM heap_page_items(get_raw_page('users', 0))`,
  );
  const F = ["u", "n", "r", "d"];
  return r.rows
    .map((x) => `${x.lp}:${F[x.lp_flags]}${x.t_infomask2 & 0x8000 ? "H" : ""}${x.t_infomask2 & 0x4000 ? "^" : ""}`)
    .join(" ");
}

const problems = [];
for (const [id, sql] of LESSONS) {
  const a = await lsn();
  let err = null;
  try {
    await db.exec(sql);
  } catch (e) {
    err = e.message;
  }
  const b = await lsn();
  // Force WAL up to b onto "disk": a non-transactional logical message with flush=true.
  await db.query(`SELECT pg_logical_emit_message(false, 'pg-xray', 'flush', true)`);
  await db.query(`SELECT pg_stat_force_next_flush()`);
  await db.query(`SELECT pg_stat_clear_snapshot()`);
  const f = await flush();
  const recs = await walBetween(a, b);
  const pages = (await one(`SELECT (pg_relation_size('users')/8192)::int AS n`)).n;
  const vm = (await one(`SELECT all_visible, all_frozen FROM pg_visibility_map('users') WHERE blkno = 0`)) ?? {};
  const st = (await one(
    `SELECT n_live_tup, n_dead_tup, n_tup_hot_upd FROM pg_stat_user_tables WHERE relname = 'users'`,
  )) ?? {};
  const xs = await one(
    `SELECT pg_xact_status(t_xmin::text::xid8) AS s FROM heap_page_items(get_raw_page('users',0)) WHERE t_xmin IS NOT NULL ORDER BY lp DESC LIMIT 1`,
  ).catch((e) => ({ s: "ERR " + e.message }));

  console.log(`── ${id}${err ? "  !! " + err : ""}`);
  console.log(`   lsn ${a} → ${b}  (flushed to ${f})  pages=${pages}  vm=${vm.all_visible ? "V" : "-"}${vm.all_frozen ? "F" : "-"}`);
  if (typeof recs === "string") {
    console.log(`   wal: ${recs}`);
    problems.push(`${id}: ${recs}`);
  } else {
    const shown = recs.slice(0, 6);
    for (const r of shown) console.log(`   wal: ${r.rec}${r.fpi_length ? ` FPI ${r.fpi_length}` : ""}  ${String(r.description).slice(0, 70)}`);
    if (recs.length > shown.length) console.log(`   wal: … ${recs.length - shown.length} more`);
    if (!recs.length && id !== "select") problems.push(`${id}: no WAL records`);
  }
  console.log(`   page0: ${(await page()).split(" ").slice(0, 14).join(" ")}${(await page()).split(" ").length > 14 ? " …" : ""}`);
  console.log(`   stats: live=${st.n_live_tup} dead=${st.n_dead_tup} hot=${st.n_tup_hot_upd}   last xmin status=${xs?.s}`);
}

console.log(`\n${problems.length ? "PROBLEMS:\n  " + problems.join("\n  ") : "no problems"}`);
await db.close();
