// Runs every ready-made statement of every hands-on stop on the Postgres that the site uses.
//   node commands.mjs [part/of]      e.g. 0/4, to run a quarter of them
// It fails if one gives an error that isn't meant to, or if one has no sentence that explains it.
import { PGlite } from "@electric-sql/pglite";
import { pg_buffercache } from "@electric-sql/pglite/contrib/pg_buffercache";
import { pageinspect } from "@electric-sql/pglite/contrib/pageinspect";
import { pg_visibility } from "@electric-sql/pglite/contrib/pg_visibility";
import { pg_walinspect } from "@electric-sql/pglite/contrib/pg_walinspect";
import { withVite } from "./vite.mjs";

/** The error is the lesson here. */
const MEANT = new Set(["key/key: (first)", "key/key: no id at all", "package/commit: with a mistake"]);
const [part, of] = (process.argv[2] ?? "0/1").split("/").map(Number);
let bad = 0;
let count = 0;
await withVite(async (load) => {
  const stops = await load("/src/watch/stops.ts");
  const { runAndLook } = await load("/src/watch/probe.ts");
  const seed = (await load("/db/seed.sql?raw")).default;
  const jobs = Object.entries(stops).flatMap(([name, list]) => Object.entries(list).filter(([, s]) => s.sql).map(([id, stop]) => ({ key: `${name.replace("Stops", "")}/${id}`, stop }))).filter((_, i) => i % of === part);
  const db = await PGlite.create({ extensions: { pageinspect, pg_walinspect, pg_visibility, pg_buffercache }, postgresqlconf: ["wal_log_hints = on"] });
  for (const { key, stop } of jobs) {
    await db.exec("RESET ALL");
    await db.exec(seed);
    for (const s of stop.setup) await db.exec(s);
    const chips = stop.chips ?? [];
    for (const c of [{ label: "(first)", sql: stop.sql, says: stop.says ?? chips.find((x) => x.sql === stop.sql)?.says }, ...chips]) {
      const name = `${key}: ${c.label}`;
      count++;
      const { result: r, extra } = await runAndLook(db, c.sql, stop.view);
      const shown = r.ok ? (extra.plan ? extra.plan["Node Type"] : extra.levels ? extra.levels.pages.join("+") : extra.size ? `${extra.size.pages} pages` : r.wal.records.length ? `${r.wal.records.filter((w) => !w.background).length} notes` : r.rows?.length ? JSON.stringify(r.rows.slice(0, 2)).slice(0, 190) : (r.command ?? "")) : r.error;
      const wrong = [r.ok === MEANT.has(name) && (r.ok ? "should fail" : "fails"), !c.says && "no explanation"].filter(Boolean);
      bad += wrong.length;
      if (wrong.length || process.env.VERBOSE) console.log(`${wrong.length ? `BAD (${wrong})` : "ok"}  ${name} → ${shown}`);
    }
  }
});
console.log(`${count} statements, ${bad} problems`);
process.exit(bad ? 1 : 0);
