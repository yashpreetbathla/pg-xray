// Talks to the signal-emitting Postgres (the pg-xray-postgres repo): runs a statement
// and returns the signals it produced as a Trace (see src/journey/types.ts).
import { execFile, execFileSync } from "node:child_process";
import { existsSync, openSync, readFileSync, readSync, closeSync, fstatSync, truncateSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = process.env.PGXRAY_POSTGRES ?? fileURLToPath(new URL("../../pg-xray-postgres", import.meta.url));
const DATA = join(ROOT, "xray-data");
const PSQL = join(ROOT, "xray-install/bin/psql");
const SIGNALS = join(DATA, "pgxray.signals");
const HEAD_BYTES = 1_000_000;
const TAIL_BYTES = 50_000;

const SETUP = `
DROP OWNED BY learner CASCADE;
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public AUTHORIZATION learner;
CREATE EXTENSION IF NOT EXISTS pageinspect SCHEMA pg_catalog;
SET ROLE learner;
CREATE TABLE users (id int PRIMARY KEY, name text);
INSERT INTO users VALUES (1, 'ada'), (2, 'grace'), (3, 'edsger');`;

function psql(args, { user, env = {} }) {
  return new Promise((resolve) => {
    const child = execFile(
      PSQL,
      ["-X", "-h", DATA, "-p", "54317", "-U", user, "-v", "ON_ERROR_STOP=1", ...args, "xray"],
      { env: { ...process.env, ...env }, maxBuffer: 8_000_000, timeout: 20_000 },
      (err, stdout, stderr) => resolve({ ok: !err, stdout, stderr }),
    );
    child.stdin?.end();
  });
}

/** Superuser queries for the portal itself: never traced. */
async function admin(sql) {
  const r = await psql(["-q", "-A", "-t", "-c", sql], { user: "postgres", env: { PGOPTIONS: "-c xray_signals=off" } });
  if (!r.ok) throw new Error(r.stderr.trim() || "could not reach the lab server");
  return r.stdout.trim();
}

export function start() {
  const script = join(ROOT, "xray/lab.sh");
  if (!existsSync(script)) throw new Error(`No signal-emitting Postgres at ${ROOT}. Set PGXRAY_POSTGRES to its path.`);
  execFileSync(script, ["start"], { stdio: ["ignore", "ignore", "inherit"] });
}
const restart = () => execFileSync(join(ROOT, "xray/lab.sh"), ["restart"], { stdio: ["ignore", "ignore", "inherit"] });
/** Kills every server process at once, with no chance to save anything, then starts it again. */
function crash() {
  execFileSync(join(ROOT, "xray-install/bin/pg_ctl"), ["-D", DATA, "-m", "immediate", "-w", "stop"], { stdio: "ignore" });
  start();
}

/** relfilenode → name and kind, for the user's own tables and indexes. */
async function relations() {
  const json = await admin(`
    SELECT coalesce(json_object_agg(c.relfilenode, json_build_object(
      'name', c.relname, 'kind', c.relkind,
      'table', (SELECT indrelid::regclass::text FROM pg_index WHERE indexrelid = c.oid))), '{}')
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r','i','m') AND c.relfilenode >= 16384`);
  return JSON.parse(json);
}

/**
 * What each table page holds, row by row, dead rows included. The first 4 and last 2 pages of each table.
 * Names are decoded for the demo table only, and only for short ones (a one-byte length header).
 */
async function pages() {
  const json = await admin(`
    SELECT coalesce(json_object_agg(key, slots), '{}') FROM (
      SELECT t.relfilenode || '/' || b AS key, json_agg(json_build_object('state', CASE
          WHEN i.lp_flags = 0 THEN 'unused'
          WHEN i.lp_flags = 2 THEN 'redirect'
          WHEN i.lp_flags = 3 THEN 'stub'
          WHEN pg_xact_status(i.t_xmin::text::xid8) = 'aborted' THEN 'dead'
          WHEN i.t_xmax::text <> '0' AND i.t_infomask & 128 = 0
               AND pg_xact_status(i.t_xmax::text::xid8) = 'committed' THEN 'dead'
          ELSE 'live' END,
        'name', CASE WHEN t.demo AND get_byte(i.t_attrs[2], 0) & 1 = 1 AND get_byte(i.t_attrs[2], 0) > 1
          THEN convert_from(substring(i.t_attrs[2] FROM 2), 'UTF8') END) ORDER BY i.lp) AS slots
      FROM (
        SELECT c.oid, c.relfilenode, pg_relation_size(c.oid) / 8192 AS n,
          c.relname = 'users' AND (SELECT array_agg(atttypid::regtype::text ORDER BY attnum) = '{integer,text}'
                                   FROM pg_attribute WHERE attrelid = c.oid AND attnum > 0) AS demo
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind = 'r') t
      CROSS JOIN LATERAL generate_series(0, t.n - 1) b
      CROSS JOIN LATERAL heap_page_item_attrs(get_raw_page(t.oid::regclass::text, b::int), t.oid::regclass) i
      WHERE b < 4 OR b >= t.n - 2
      GROUP BY 1) p`);
  return JSON.parse(json);
}

/** Reads the signal file, capped: a bulk statement can write millions of lines. */
function readSignals() {
  if (!existsSync(SIGNALS)) return { lines: [], truncated: false };
  const fd = openSync(SIGNALS, "r");
  try {
    const size = fstatSync(fd).size;
    const read = (pos, len) => {
      const b = Buffer.alloc(len);
      return b.toString("utf8", 0, readSync(fd, b, 0, len, pos));
    };
    if (size <= HEAD_BYTES + TAIL_BYTES) return { lines: read(0, size).split("\n"), truncated: false };
    const head = read(0, HEAD_BYTES).split("\n").slice(0, -1);
    const tail = read(size - TAIL_BYTES, TAIL_BYTES).split("\n").slice(1);
    return { lines: [...head, ...tail], truncated: true };
  } finally {
    closeSync(fd);
  }
}

function parse(line, t0) {
  const [us, , proc, name, func, at, ...kv] = line.split("\t");
  const data = {};
  for (const pair of kv) {
    const i = pair.indexOf("=");
    const v = pair.slice(i + 1);
    data[pair.slice(0, i)] = /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
  }
  return { t: Number(us) - t0, proc, name, func, at, data };
}

// What the table files on disk hold. Memory runs ahead of this between checkpoints, so it
// only advances when a page.written signal says a page really went out.
let disk = {};

/** Back to a users table with three rows, all of it on disk. */
export function reset() {
  return enqueue(async () => {
    await admin(SETUP);
    await admin("CHECKPOINT");
    disk = await pages();
  });
}

/** cold: restart first, so nothing is in shared buffers. */
export const run = (sql, { cold = false } = {}) => enqueue(() => trace(sql, cold));

// One at a time: the signal file belongs to whoever is running.
let queue = Promise.resolve();
function enqueue(job) {
  const p = queue.then(job);
  queue = p.catch(() => {});
  return p;
}

async function trace(sql, cold) {
  // psql -c treats a leading backslash as a client command (\! runs a shell).
  const text = sql.trim();
  if (!text) throw new Error("Type a statement first.");
  if (text.startsWith("\\")) throw new Error("psql commands aren't supported here, only SQL.");

  const before = { rels: await relations(), pages: await pages(), disk };
  if (cold) restart(); // after the snapshot, which itself reads pages into memory
  if (existsSync(SIGNALS)) truncateSync(SIGNALS, 0);
  const out = await psql(["-c", text], { user: "learner" });
  const { lines, truncated } = readSignals();
  const rels = { ...before.rels, ...(await relations()) };
  const after = await pages();

  const rows = lines.filter((l) => l.includes("\t"));
  const t0 = rows.length ? Number(rows[0].split("\t", 1)[0]) : 0;
  const signals = rows
    .map((l) => parse(l, t0))
    // relations outside the user's schema (TOAST, dropped or temporary files) have no name to show
    .filter((s) => !s.data.rel || rels[s.data.rel]);

  disk = { ...disk };
  for (const s of signals) {
    if (s.name !== "page.written" || s.data.fork !== 0) continue;
    const key = `${s.data.rel}/${s.data.blk}`;
    if (after[key]) disk[key] = after[key];
  }

  return {
    sql: text,
    ok: out.ok,
    reply: (out.ok ? out.stdout : out.stderr.replace(/^ERROR:\s*/m, "")).trim().slice(0, 2000),
    rels,
    before: before.pages,
    after,
    disk: before.disk,
    signals,
    truncated,
  };
}

/** Runs a statement, crashes the server before or after it commits, and reports what survived. */
export function crashDuring(sql, { committed }) {
  return enqueue(async () => {
    if (existsSync(SIGNALS)) truncateSync(SIGNALS, 0);
    const logStart = readFileSync(join(DATA, "server.log"), "utf8").length;
    // Uncommitted: the statement finishes, then its transaction is held open until the crash.
    const done = psql(["-c", committed ? sql : `BEGIN; ${sql} SELECT pg_sleep(8); COMMIT;`], { user: "learner" });
    if (committed) await done;
    else while (!readSignals().lines.some((l) => l.includes("\ttuple.placed\t"))) await new Promise((r) => setTimeout(r, 20));
    crash();
    await done;
    const names = await admin("SELECT coalesce(json_agg(name ORDER BY id), '[]') FROM users");
    const log = readFileSync(join(DATA, "server.log"), "utf8").slice(logStart);
    return {
      rows: JSON.parse(names),
      log: log.split("\n").filter((l) => /not properly shut down|redo (starts|done)/.test(l)).map((l) => l.replace(/^.*?LOG:\s*/, "")),
    };
  });
}
