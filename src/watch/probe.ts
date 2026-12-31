import type { PGlite } from "@electric-sql/pglite";
import { snapshot } from "@shared/inspect";
import type { RunResult } from "@shared/types";
import { runOn } from "@/engine/run";

/** One page on the way from the root of an index down to the row. */
export type TreeStep = { blk: number; level: number; pages: number; low: number | null; high: number | null; entries: number };
export type TreePath = { key: number; steps: TreeStep[]; heap: { blk: number; slot: number; pages: number } | null; top: number };

export type PlanNode = {
  "Node Type": string;
  "Relation Name"?: string;
  "Index Name"?: string;
  "Plan Rows": number;
  "Actual Rows": number;
  "Actual Loops": number;
  "Shared Hit Blocks"?: number;
  "Shared Read Blocks"?: number;
  "Hash Batches"?: number;
  Plans?: PlanNode[];
};
export type Extra = { tree?: TreePath; plan?: PlanNode; size?: { pages: number; dead: number }; levels?: Levels };
/** How many pages each level of an index has, the root first. */
export type Levels = { pages: number[]; rows: number };

/** One line on an index page. On the upper levels it's a signpost: from this number on, go to that page. On a leaf it's the address of a row. */
export type Sign = { from: number | null; blk: number; slot: number };
export type SignPage = { blk: number; level: number; signs: Sign[]; high: number | null; /** how many there are, when only some are listed */ count?: number };

/** int4 keys come out of bt_page_items as "77 97 01 00 …", lowest byte first */
const int4 = (data: string | null) => (data ? data.split(" ").slice(0, 4).reduce((n, b, i) => n + parseInt(b, 16) * 256 ** i, 0) : null);

const ADDRESS = /\((\d+),(\d+)\)/;

/** Everything that is written on one page of an index. */
export async function readSigns(db: PGlite, index: string, blk: number): Promise<SignPage> {
  const { level, next } = (await db.query<{ level: number; next: number }>(`SELECT btpo_level::int AS level, btpo_next::int AS next FROM bt_page_stats($1, $2)`, [index, blk])).rows[0];
  const items = (await db.query<{ ctid: string; data: string | null }>(`SELECT ctid::text, data FROM bt_page_items($1, $2) ORDER BY itemoffset`, [index, blk])).rows;
  // every page but the last of its level starts with a copy of the first key of its neighbour
  const high = next ? int4(items.shift()!.data) : null;
  return { blk, level, high, signs: items.map((i) => { const at = ADDRESS.exec(i.ctid)!; return { from: int4(i.data), blk: Number(at[1]), slot: Number(at[2]) }; }) };
}
export const rootOf = async (db: PGlite, index: string) => (await db.query<{ root: number }>(`SELECT root::int FROM bt_metap($1)`, [index])).rows[0].root;
/** The rule of every B-tree: take the last sign that isn't bigger than the key. */
export const follow = (signs: Sign[], key: number) => signs.findLastIndex((s) => s.from === null || s.from <= key);

async function levelsOf(db: PGlite, index: string, table: string): Promise<Levels> {
  const { n } = (await db.query<{ n: number }>(`SELECT (pg_relation_size($1::regclass) / 8192)::int AS n`, [index])).rows[0];
  const pages = (await db.query<{ c: number }>(`SELECT count(*)::int AS c FROM generate_series(1, $2::int) p, bt_page_stats($1, p) s GROUP BY btpo_level ORDER BY btpo_level DESC`, [index, n - 1])).rows.map((r) => r.c);
  const { rows } = (await db.query<{ rows: number }>(`SELECT count(*)::int AS rows FROM ${table}`)).rows[0];
  return { pages, rows };
}

/** Walk a real B-tree the way Postgres does: at every level, the last entry that isn't bigger than the key. */
export async function descend(db: PGlite, index: string, table: string, key: number): Promise<TreePath> {
  const one = async <T,>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
  const { n } = await one<{ n: number }>(`SELECT (pg_relation_size($1::regclass) / 8192)::int AS n`, [index]);
  const { heap, top } = await one<{ heap: number; top: number }>(`SELECT (pg_relation_size($1::regclass) / 8192)::int AS heap, (SELECT max(id) FROM ${table})::int AS top`, [table]);
  const counts = new Map((await db.query<{ level: number; c: number }>(`SELECT s.btpo_level::int AS level, count(*)::int AS c FROM generate_series(1, $2::int) p, bt_page_stats($1, p) s GROUP BY 1`, [index, n - 1])).rows.map((r) => [r.level, r.c]));

  const steps: TreeStep[] = [];
  let blk = await rootOf(db, index);
  for (;;) {
    const { level, signs, high } = await readSigns(db, index, blk);
    steps.push({ blk, level, pages: counts.get(level) ?? 1, low: signs[level ? 1 : 0]?.from ?? null, high, entries: signs.length });
    const pick = signs[follow(signs, key)];
    if (level === 0) return { key, steps, top, heap: pick?.from === key ? { blk: pick.blk, slot: pick.slot, pages: heap } : null };
    blk = pick.blk;
  }
}

/**
 * Run without looking at pages or WAL. One UPDATE of a big table writes hundreds of thousands of
 * WAL records, and decoding them would freeze the tab for a stop that never shows them.
 */
async function runPlain(db: PGlite, sqlIn: string): Promise<RunResult> {
  const sql = sqlIn.trim();
  const nothing = await snapshot(db);
  let error: string | undefined;
  let last: { rows: Record<string, unknown>[]; fields: { name: string }[]; affectedRows?: number } | undefined;
  const t0 = performance.now();
  try {
    // one by one, like psql: sent together, they'd be one transaction, and VACUUM refuses to run in one
    const split = statements(sql);
    const parts = sql.includes("$$") || split.some((x) => x.split("'").length % 2 === 0) ? [sql] : split;
    for (const part of parts) last = (await db.exec(part)).at(-1) as typeof last;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const durationMs = Math.round((performance.now() - t0) * 10) / 10;
  await db.exec("ROLLBACK").catch(() => {});
  await db.query("SELECT pg_stat_force_next_flush()");
  return {
    ok: !error,
    sql,
    error,
    command: error ? undefined : statements(sql).at(-1)?.split(/\s+/)[0]?.toUpperCase(),
    rowCount: last?.affectedRows ?? last?.rows?.length ?? null,
    fields: last?.fields?.map((f) => f.name),
    rows: last?.rows?.slice(0, 50),
    durationMs,
    wal: { startLsn: "", endLsn: "", bytes: 0, records: [] },
    before: nothing,
    after: nothing,
  };
}

const statements = (sql: string) => sql.split(";").map((s) => s.trim()).filter(Boolean);

/** Run it, and also look at the thing this stop is about. */
export async function runAndLook(db: PGlite, sql: string, view: string): Promise<{ result: RunResult; extra: Extra }> {
  if (view === "plan") {
    const all = statements(sql);
    const asks = /^(select|with|table|values)\b/i.test(all.at(-1) ?? "");
    if (!asks) return { result: await runPlain(db, sql), extra: {} };
    const result = await runPlain(db, [...all.slice(0, -1), `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, FORMAT JSON) ${all.at(-1)}`].join(";\n"));
    // an experiment like “SET enable_seqscan = off” is over when its query is done
    if (all.length > 1) await db.exec("RESET ALL");
    const json = result.rows?.[0]?.["QUERY PLAN"];
    const plan = (typeof json === "string" ? JSON.parse(json) : json) as { Plan: PlanNode }[] | undefined;
    return { result: { ...result, sql }, extra: { plan: plan?.[0].Plan } };
  }
  const result = await (["table", "tree", "size", "levels", "explain"].includes(view) ? runPlain : runOn)(db, sql);
  if (!result.ok) return { result, extra: {} };
  if (view === "tree") {
    const key = /\bid\s*=\s*(\d+)/i.exec(sql);
    return { result, extra: key ? { tree: await descend(db, "people_pkey", "people", Number(key[1])) } : {} };
  }
  if (view === "levels") return { result, extra: { levels: await levelsOf(db, "people_pkey", "people") } };
  if (view === "size") {
    // VACUUM FULL leaves the old counter behind; count again so the bar doesn't lie
    if (/vacuum\s*(full|\([^)]*full)/i.test(sql)) await db.query(`ANALYZE people`);
    const size = (await db.query<{ pages: number; dead: number }>(`SELECT (pg_relation_size('people') / 8192)::int AS pages, coalesce((SELECT n_dead_tup FROM pg_stat_user_tables WHERE relname = 'people'), 0)::int AS dead`)).rows[0];
    return { result, extra: { size } };
  }
  return { result, extra: {} };
}

export const pagesOf = (p: PlanNode) => (p["Shared Hit Blocks"] ?? 0) + (p["Shared Read Blocks"] ?? 0);
export const rowsOf = (p: PlanNode) => Math.round(p["Actual Rows"] * p["Actual Loops"]);
