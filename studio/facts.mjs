// Records what the films draw: every page, address and transaction id in them comes from here.
//   npm run facts
import { writeFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pg_buffercache } from "@electric-sql/pglite/contrib/pg_buffercache";
import { pageinspect } from "@electric-sql/pglite/contrib/pageinspect";
import { pg_visibility } from "@electric-sql/pglite/contrib/pg_visibility";
import { pg_walinspect } from "@electric-sql/pglite/contrib/pg_walinspect";
import { withVite } from "./vite.mjs";

await withVite(async (load) => {
  const { runOn } = await load("/src/engine/run.ts");
  const { pageOf, entriesOf } = await load("/src/watch/page.ts");
  const { runAndLook, readSigns, rootOf, follow } = await load("/src/watch/probe.ts");
  const { STEPS, BIG, PEOPLE, ORDERS, CROWD, QUERIES } = await load("/src/watch/steps.ts");
  const seed = (await load("/db/seed.sql?raw")).default;

  const fresh = async (setup = []) => {
    const db = await PGlite.create({ extensions: { pageinspect, pg_walinspect, pg_visibility, pg_buffercache }, postgresqlconf: ["wal_log_hints = on"] });
    await db.exec(seed);
    for (const s of setup) await db.exec(s);
    return db;
  };
  const view = (s) => ({ page: pageOf(s), indexes: Object.fromEntries(s.indexes.map((ix) => [ix.name, entriesOf(ix)])) });
  const run = async (db, sql) => {
    const r = await runOn(db, sql);
    if (!r.ok) throw new Error(`${sql}: ${r.error}`);
    return r;
  };
  const step = async (db, sql) => {
    const r = await run(db, sql);
    return { sql, bytes: r.wal.bytes, notes: r.wal.records.filter((w) => !w.background).map((w) => `${w.rmgr}/${w.type}`), before: view(r.before), after: view(r.after) };
  };

  const facts = {};
  facts.insert = await step(await fresh(), STEPS.insert);
  const db = await fresh();
  facts.hot = await step(db, STEPS.hot);
  facts.email = await step(db, STEPS.email);
  facts.vacuum = await step(db, STEPS.vacuum);
  const big = await fresh(BIG);
  facts.cost = [];
  for (const sql of [STEPS.hot, "CHECKPOINT;", STEPS.hot, STEPS.hot]) {
    const r = await run(big, sql);
    facts.cost.push({ sql, bytes: r.wal.bytes });
  }

  // the bigger tables: one B-tree walk, the plans, and how a table grows
  const look = async (db, sql, view) => {
    const { result, extra } = await runAndLook(db, sql, view);
    if (!result.ok) throw new Error(`${sql}: ${result.error}`);
    return extra;
  };
  const trim = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => ["Node Type", "Relation Name", "Index Name", "Plan Rows", "Actual Rows", "Actual Loops", "Shared Hit Blocks", "Shared Read Blocks", "Hash Batches", "Plans", "Total Cost"].includes(k)).map(([k, v]) => [k, k === "Plans" ? v.map(trim) : v]));
  const world = await fresh([...PEOPLE, ...ORDERS]);
  facts.tree = (await look(world, QUERIES.byId, "tree")).tree;
  // what is written on the three pages of that walk; only the lines around the right one are drawn
  const id = 137042;
  const near = (p) => { const i = follow(p.signs, id); const a = Math.max(0, i - 3); return { ...p, count: p.signs.length, signs: p.signs.slice(a, a + 7) }; };
  const root = await readSigns(world, "people_pkey", await rootOf(world, "people_pkey"));
  const middle = await readSigns(world, "people_pkey", root.signs[follow(root.signs, id)].blk);
  const leaf = await readSigns(world, "people_pkey", middle.signs[follow(middle.signs, id)].blk);
  facts.signs = { root: near(root), middle: near(middle), leaf: near(leaf) };
  const text = async (sql) => (await world.query(sql)).rows.map((r) => r["QUERY PLAN"]);
  facts.explain = { byId: await text(`EXPLAIN ${QUERIES.byId}`), byName: await text(`EXPLAIN ${QUERIES.byName}`), ran: await text(`EXPLAIN (ANALYZE, BUFFERS) ${QUERIES.byName}`) };
  facts.plans = {};
  for (const [name, sql] of Object.entries(QUERIES)) facts.plans[name] = trim((await look(world, sql, "plan")).plan);
  const crowd = await fresh(CROWD);
  facts.sizes = [(await look(crowd, "SELECT 1", "size")).size];
  for (const sql of ["UPDATE people SET city = city + 1;", "VACUUM people;", "UPDATE people SET city = city + 1;"]) facts.sizes.push((await look(crowd, sql, "size")).size);
  const frozen = await fresh();
  facts.freeze = await step(frozen, "VACUUM (FREEZE) users;");
  console.log(JSON.stringify(facts.tree), "\n", facts.sizes, "\n", Object.entries(facts.plans).map(([k, v]) => `${k}: ${v["Node Type"]} cost ${v["Total Cost"]} guess ${v["Plan Rows"]} real ${v["Actual Rows"]}`).join("\n "));

  writeFileSync(new URL("../src/watch/facts.json", import.meta.url), `${JSON.stringify(facts)}\n`);
  console.log(facts.cost.map((c) => `${c.sql.slice(0, 10)} ${c.bytes} B`).join(" · "));
});
process.exit(0);
