import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import express from "express";
import pg from "pg";
import type { Preset, RunResult } from "../shared/types.js";
import { snapshot, walBetween } from "./inspect.js";

const PORT = 3001;
const HOST = "127.0.0.1"; // local only: this API runs arbitrary SQL as a superuser
const DB = {
  host: "127.0.0.1",
  port: 54329,
  user: "xray",
  database: "xray",
  application_name: "pg-xray",
};

// Inspector connections: read-only work (pageinspect, stats, walinspect).
const pool = new pg.Pool({ ...DB, max: 4 });

const SEED = fileURLToPath(new URL("../db/seed.sql", import.meta.url));

export const PRESETS: Preset[] = [
  {
    id: "insert",
    label: "Insert a row",
    sql: "INSERT INTO users (id, name, email, score)\nVALUES (6, 'linus', 'linus@torvalds.dev', 60);",
    teaches: "new tuple + line pointer, xmin, one entry per index",
  },
  {
    id: "hot-update",
    label: "HOT update",
    sql: "UPDATE users SET score = score + 1 WHERE id = 1;",
    teaches: "non-indexed column → same page, zero index writes",
  },
  {
    id: "indexed-update",
    label: "Update an indexed column",
    sql: "UPDATE users SET email = 'grace@navy.mil' WHERE id = 2;",
    teaches: "not HOT: new version + new entries in every index",
  },
  {
    id: "delete",
    label: "Delete a row",
    sql: "DELETE FROM users WHERE id = 3;",
    teaches: "only stamps xmax — bytes stay until VACUUM",
  },
  {
    id: "rollback",
    label: "Update, then roll back",
    sql: "BEGIN;\nUPDATE users SET name = 'nobody' WHERE id = 4;\nROLLBACK;",
    teaches: "aborted xid: the new version is dead on arrival",
  },
  {
    id: "select",
    label: "Plain SELECT",
    sql: "SELECT * FROM users;",
    teaches: "reads can write WAL: hint bits (+ FPI after checkpoint)",
  },
  {
    id: "vacuum",
    label: "VACUUM",
    sql: "VACUUM users;",
    teaches: "prunes dead tuples, cleans indexes, sets VM bits",
  },
  {
    id: "freeze",
    label: "VACUUM (FREEZE)",
    sql: "VACUUM (FREEZE) users;",
    teaches: "freezes xmin so tuples outlive xid wraparound",
  },
  {
    id: "checkpoint",
    label: "CHECKPOINT",
    sql: "CHECKPOINT;",
    teaches: "next change to each page logs a full-page image",
  },
  {
    id: "bulk",
    label: "Insert 60 rows",
    sql: "INSERT INTO users\nSELECT g, 'user' || g, 'user' || g || '@x.dev', g\nFROM generate_series(100, 159) AS g;",
    teaches: "fill the page, spill onto page 1",
  },
  {
    id: "update-all",
    label: "Update every row",
    sql: "UPDATE users SET score = score + 1;",
    teaches: "watch HOT fail once the page runs out of room",
  },
  {
    id: "truncate-like",
    label: "Delete everything",
    sql: "DELETE FROM users;",
    teaches: "every tuple dead; the table doesn't shrink",
  },
];

const app = express();
app.use(express.json({ limit: "64kb" }));

app.get("/api/presets", (_req, res) => res.json(PRESETS));

app.get("/api/snapshot", async (_req, res) => {
  try {
    res.json(await snapshot(pool));
  } catch (e) {
    res.status(503).json({ error: (e as Error).message });
  }
});

app.post("/api/reset", async (_req, res) => {
  try {
    const sql = await readFile(SEED, "utf8");
    await pool.query(sql);
    res.json(await snapshot(pool));
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

app.post("/api/run", async (req, res) => {
  const sql = String(req.body?.sql ?? "").trim();
  if (!sql) return res.status(400).json({ error: "empty sql" });

  try {
    const before = await snapshot(pool);
    const startLsn = (await pool.query<{ l: string }>(`SELECT pg_current_wal_insert_lsn()::text AS l`)).rows[0].l;

    // Fresh connection per run: a stray BEGIN or failed transaction can never leak
    // into the next run, because closing the session rolls it back.
    const client = new pg.Client(DB);
    await client.connect();
    const t0 = performance.now();
    let error: string | undefined;
    let last: pg.QueryResult | undefined;
    try {
      const out = (await client.query(sql)) as pg.QueryResult | pg.QueryResult[];
      last = Array.isArray(out) ? out[out.length - 1] : out;
    } catch (e) {
      error = (e as Error).message;
    }
    const durationMs = Math.round((performance.now() - t0) * 10) / 10;
    // Push this session's stats counters out now so the "after" view is current.
    await client.query(`SELECT pg_stat_force_next_flush()`).catch(() => {});
    await client.end();

    const endLsn = (await pool.query<{ l: string }>(`SELECT pg_current_wal_insert_lsn()::text AS l`)).rows[0].l;
    // Aborts and VACUUM don't flush WAL at once, and pg_walinspect only reads
    // flushed WAL. The background WAL writer flushes within wal_writer_delay,
    // so wait (briefly) until the flush point has passed this run's end.
    await waitForFlush(endLsn);
    const records = await walBetween(pool, startLsn, endLsn);
    const bytes = Number(
      (await pool.query<{ b: string }>(`SELECT ($2::pg_lsn - $1::pg_lsn)::bigint AS b`, [startLsn, endLsn])).rows[0].b,
    );

    const after = await snapshot(pool);

    const result: RunResult = {
      ok: !error,
      sql,
      error,
      command: last?.command,
      rowCount: last?.rowCount ?? null,
      fields: last?.fields?.map((f) => f.name),
      rows: last?.rows?.slice(0, 50),
      durationMs,
      wal: { startLsn, endLsn, bytes, records },
      before,
      after,
    };
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

async function waitForFlush(lsn: string, timeoutMs = 2000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const r = await pool.query<{ ok: boolean }>(`SELECT pg_current_wal_flush_lsn() >= $1::pg_lsn AS ok`, [lsn]);
    if (r.rows[0]?.ok) return;
    await new Promise((res) => setTimeout(res, 25));
  }
}

app.listen(PORT, HOST, () => {
  console.log(`pg-xray api → http://${HOST}:${PORT}`);
});
