// Environment-agnostic inspector: runs against node-postgres (server) or PGlite (browser).
import type {
  HeapItem,
  HeapPage,
  IndexInfo,
  IndexItem,
  IndexPage,
  LpFlag,
  Snapshot,
  TableStats,
  WalRecord,
} from "./types.js";

export const TABLE = "users";
const MAX_HEAP_PAGES = 8;
const MAX_INDEX_PAGES = 6;

/** Minimal query interface satisfied by both node-postgres and PGlite. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Q = { query<R = any>(sql: string, params?: unknown[]): Promise<{ rows: R[] }> };

/* ------------------------------------------------------------------ */
/* infomask bits (src/include/access/htup_details.h)                   */
/* ------------------------------------------------------------------ */
const HEAP_HASNULL = 0x0001;
const HEAP_XMAX_LOCK_ONLY = 0x0080;
const HEAP_XMIN_COMMITTED = 0x0100;
const HEAP_XMIN_INVALID = 0x0200;
const HEAP_XMIN_FROZEN = HEAP_XMIN_COMMITTED | HEAP_XMIN_INVALID;
const HEAP_XMAX_COMMITTED = 0x0400;
const HEAP_XMAX_INVALID = 0x0800;
const HEAP_UPDATED = 0x2000;
// infomask2
const HEAP_HOT_UPDATED = 0x4000;
const HEAP_ONLY_TUPLE = 0x8000;

const LP_FLAGS: LpFlag[] = ["unused", "normal", "redirect", "dead"];

/* ------------------------------------------------------------------ */
/* datum decoding — enough for the demo table's int / text / bool cols  */
/* ------------------------------------------------------------------ */

const utf8 = new TextDecoder();
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => {
  const clean = h.replace(/^\\x/, "").replace(/\s+/g, "");
  const out = new Uint8Array(clean.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
};
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

/** Decode a varlena datum (with its header) to a UTF-8 string. */
function decodeVarlena(buf: Uint8Array): string {
  if (buf.length === 0) return "";
  const b0 = buf[0];
  if (b0 === 0x01) return "⟨toasted: stored out of line⟩";
  if (b0 & 0x01) {
    // 1-byte header: length (incl. header) in the upper 7 bits
    const len = b0 >> 1;
    return utf8.decode(buf.subarray(1, Math.min(len, buf.length)));
  }
  const hdr = view(buf).getUint32(0, true);
  if (hdr & 0x02) return "⟨compressed inline⟩";
  const len = hdr >>> 2;
  return utf8.decode(buf.subarray(4, Math.min(len, buf.length)));
}

function decodeDatum(buf: Uint8Array | null, type: string): string | null {
  if (buf === null) return null;
  switch (type) {
    case "integer":
      return buf.length >= 4 ? String(view(buf).getInt32(0, true)) : hex(buf);
    case "bigint":
      return buf.length >= 8 ? view(buf).getBigInt64(0, true).toString() : hex(buf);
    case "smallint":
      return buf.length >= 2 ? String(view(buf).getInt16(0, true)) : hex(buf);
    case "boolean":
      return buf[0] ? "true" : "false";
    case "text":
    case "character varying":
    case "name":
      return decodeVarlena(buf);
    default:
      return `\\x${hex(buf)}`;
  }
}

/** btree `data` column is space-separated hex of the key datum(s), padded to MAXALIGN. */
function decodeIndexKey(hex: string | null, type: string): string {
  if (!hex) return "−∞";
  return decodeDatum(fromHex(hex), type) ?? "NULL";
}

/** pageinspect bytea[] may arrive as Uint8Array[] (Buffer is one) or as Postgres hex text. */
function toBuffers(attrs: unknown): (Uint8Array | null)[] | null {
  if (attrs == null) return null;
  if (Array.isArray(attrs)) {
    return attrs.map((a) => {
      if (a == null) return null;
      if (a instanceof Uint8Array) return a;
      return fromHex(String(a));
    });
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* snapshot                                                            */
/* ------------------------------------------------------------------ */

type Column = { name: string; type: string };

async function columns(q: Q): Promise<Column[]> {
  const r = await q.query<{ name: string; type: string }>(
    `SELECT attname AS name, format_type(atttypid, NULL) AS type
       FROM pg_attribute
      WHERE attrelid = $1::regclass AND attnum > 0 AND NOT attisdropped
      ORDER BY attnum`,
    [TABLE],
  );
  return r.rows;
}

/**
 * Transaction status for every xid we saw, straight from the commit log.
 * We deliberately do NOT `SELECT` from the table to decide visibility:
 * that would set hint bits (and write WAL), hiding exactly what we want to show.
 */
async function xactStatus(q: Q, xids: Set<string>): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const list = [...xids].filter((x) => x && x !== "0" && x !== "1" && x !== "2");
  if (!list.length) return out;
  const r = await q.query<{ xid: string; status: string | null }>(
    `WITH epoch AS (SELECT (pg_current_xact_id()::text::bigint >> 32) AS e)
     SELECT x AS xid,
            pg_xact_status((((SELECT e FROM epoch) << 32) | x::bigint)::text::xid8) AS status
       FROM unnest($1::text[]) AS x`,
    [list],
  );
  for (const row of r.rows) out.set(row.xid, row.status ?? "unknown");
  return out;
}

function isVisible(
  item: { lpFlag: LpFlag; xmin: string | null; xmax: string | null; infomask: number },
  status: Map<string, string>,
): boolean {
  if (item.lpFlag !== "normal") return false;
  const m = item.infomask;
  const xminFrozen = (m & HEAP_XMIN_FROZEN) === HEAP_XMIN_FROZEN;
  const xminOk =
    xminFrozen ||
    (m & HEAP_XMIN_COMMITTED) !== 0 ||
    ((m & HEAP_XMIN_INVALID) === 0 && status.get(item.xmin ?? "") === "committed");
  if (!xminOk) return false;
  if (!item.xmax || item.xmax === "0") return true;
  if (m & HEAP_XMAX_LOCK_ONLY) return true;
  if (m & HEAP_XMAX_INVALID) return true;
  if (m & HEAP_XMAX_COMMITTED) return false;
  return status.get(item.xmax) !== "committed";
}

async function heapPages(q: Q, cols: Column[]): Promise<HeapPage[]> {
  const n = await q.query<{ n: number }>(
    `SELECT (pg_relation_size($1::regclass) / current_setting('block_size')::int)::int AS n`,
    [TABLE],
  );
  const nPages = Math.min(n.rows[0]?.n ?? 0, MAX_HEAP_PAGES);

  const vm = await q.query<{ blkno: string; all_visible: boolean; all_frozen: boolean }>(
    `SELECT blkno, all_visible, all_frozen FROM pg_visibility_map($1::regclass)`,
    [TABLE],
  );
  const vmMap = new Map(vm.rows.map((r) => [Number(r.blkno), r]));

  type RawItem = {
    lp: number;
    lp_off: number;
    lp_flags: number;
    lp_len: number;
    t_xmin: string | null;
    t_xmax: string | null;
    t_ctid: string | null;
    t_infomask: number | null;
    t_infomask2: number | null;
    t_attrs: unknown;
  };

  const raw: { blkno: number; header: Record<string, unknown>; items: RawItem[] }[] = [];
  const xids = new Set<string>();

  for (let blk = 0; blk < nPages; blk++) {
    const h = await q.query(`SELECT * FROM page_header(get_raw_page($1, $2))`, [TABLE, blk]);
    const it = await q.query<RawItem>(
      `SELECT lp, lp_off, lp_flags, lp_len,
              t_xmin::text, t_xmax::text, t_ctid::text,
              t_infomask, t_infomask2, t_attrs
         FROM heap_page_item_attrs(get_raw_page($1, $2), $1::regclass)
        ORDER BY lp`,
      [TABLE, blk],
    );
    for (const r of it.rows) {
      if (r.t_xmin) xids.add(r.t_xmin);
      if (r.t_xmax) xids.add(r.t_xmax);
    }
    raw.push({ blkno: blk, header: h.rows[0], items: it.rows });
  }

  const status = await xactStatus(q, xids);

  return raw.map(({ blkno, header, items }) => {
    const lower = Number(header.lower);
    const upper = Number(header.upper);
    const v = vmMap.get(blkno);
    return {
      blkno,
      lsn: String(header.lsn),
      lower,
      upper,
      special: Number(header.special),
      pageSize: Number(header.pagesize),
      freeBytes: upper - lower,
      pruneXid: String(header.prune_xid),
      allVisible: !!v?.all_visible,
      allFrozen: !!v?.all_frozen,
      items: items.map((r): HeapItem => {
        const lpFlag = LP_FLAGS[r.lp_flags] ?? "unused";
        const m = r.t_infomask ?? 0;
        const m2 = r.t_infomask2 ?? 0;
        const attrs = toBuffers(r.t_attrs);
        const values =
          lpFlag === "normal" && attrs
            ? Object.fromEntries(cols.map((c, i) => [c.name, decodeDatum(attrs[i] ?? null, c.type)]))
            : null;
        return {
          lp: r.lp,
          lpFlag,
          lpOff: r.lp_off,
          lpLen: r.lp_len,
          redirectTo: lpFlag === "redirect" ? r.lp_off : null,
          ctid: r.t_ctid,
          xmin: r.t_xmin,
          xmax: r.t_xmax,
          flags: {
            xminCommitted: (m & HEAP_XMIN_COMMITTED) !== 0 && (m & HEAP_XMIN_FROZEN) !== HEAP_XMIN_FROZEN,
            xminInvalid: (m & HEAP_XMIN_INVALID) !== 0 && (m & HEAP_XMIN_FROZEN) !== HEAP_XMIN_FROZEN,
            xminFrozen: (m & HEAP_XMIN_FROZEN) === HEAP_XMIN_FROZEN,
            xmaxCommitted: (m & HEAP_XMAX_COMMITTED) !== 0,
            xmaxInvalid: (m & HEAP_XMAX_INVALID) !== 0,
            xmaxLockOnly: (m & HEAP_XMAX_LOCK_ONLY) !== 0,
            updated: (m & HEAP_UPDATED) !== 0,
            hotUpdated: (m2 & HEAP_HOT_UPDATED) !== 0,
            heapOnly: (m2 & HEAP_ONLY_TUPLE) !== 0,
            hasNulls: (m & HEAP_HASNULL) !== 0,
          },
          rawInfomask: m,
          rawInfomask2: m2,
          visible: isVisible({ lpFlag, xmin: r.t_xmin, xmax: r.t_xmax, infomask: m }, status),
          values,
        };
      }),
    };
  });
}

async function indexes(q: Q, cols: Column[]): Promise<IndexInfo[]> {
  const ix = await q.query<{ name: string; column: string; is_primary: boolean; pages: number }>(
    `SELECT i.relname AS name, a.attname AS column, x.indisprimary AS is_primary,
            (pg_relation_size(i.oid) / current_setting('block_size')::int)::int AS pages
       FROM pg_index x
       JOIN pg_class i ON i.oid = x.indexrelid
       JOIN pg_am am ON am.oid = i.relam AND am.amname = 'btree'
       JOIN pg_attribute a ON a.attrelid = x.indrelid AND a.attnum = x.indkey[0]
      WHERE x.indrelid = $1::regclass
      ORDER BY x.indisprimary DESC, i.relname`,
    [TABLE],
  );

  const out: IndexInfo[] = [];
  for (const idx of ix.rows) {
    const type = cols.find((c) => c.name === idx.column)?.type ?? "text";
    const pages: IndexPage[] = [];
    // block 0 is the metapage
    for (let blk = 1; blk < Math.min(idx.pages, MAX_INDEX_PAGES + 1); blk++) {
      const st = await q.query<{ type: string; btpo_level: number }>(
        `SELECT type, btpo_level FROM bt_page_stats($1, $2)`,
        [idx.name, blk],
      );
      const t = st.rows[0]?.type;
      const kind: IndexPage["kind"] =
        t === "l" ? "leaf" : t === "r" ? "root" : t === "i" ? "internal" : t === "d" ? "deleted" : "other";
      let items: IndexItem[] = [];
      if (kind !== "deleted") {
        const it = await q.query<{
          itemoffset: number;
          data: string | null;
          dead: boolean | null;
          htid: string | null;
          tids: string[] | null;
        }>(
          `SELECT itemoffset, data, dead, htid::text, tids::text[] FROM bt_page_items($1, $2) ORDER BY itemoffset`,
          [idx.name, blk],
        );
        items = it.rows.map((r) => ({
          offset: r.itemoffset,
          key: decodeIndexKey(r.data, type),
          heapTids: r.tids?.length ? r.tids : r.htid ? [r.htid] : [],
          dead: !!r.dead,
          isPivot: !r.htid,
        }));
      }
      pages.push({ blkno: blk, kind, level: st.rows[0]?.btpo_level ?? 0, items });
    }
    out.push({ name: idx.name, column: idx.column, isPrimary: idx.is_primary, pages });
  }
  return out;
}

async function stats(q: Q): Promise<TableStats> {
  await q.query(`SELECT pg_stat_clear_snapshot()`);
  const r = await q.query(
    `SELECT n_live_tup, n_dead_tup, n_tup_ins, n_tup_upd, n_tup_hot_upd, n_tup_del,
            vacuum_count, last_vacuum,
            (pg_relation_size($1::regclass) / current_setting('block_size')::int)::int AS rel_pages,
            pg_relation_size($1::regclass) AS rel_bytes
       FROM pg_stat_user_tables WHERE relid = $1::regclass`,
    [TABLE],
  );
  const s = r.rows[0] ?? {};
  return {
    liveTuples: Number(s.n_live_tup ?? 0),
    deadTuples: Number(s.n_dead_tup ?? 0),
    inserts: Number(s.n_tup_ins ?? 0),
    updates: Number(s.n_tup_upd ?? 0),
    hotUpdates: Number(s.n_tup_hot_upd ?? 0),
    deletes: Number(s.n_tup_del ?? 0),
    vacuumCount: Number(s.vacuum_count ?? 0),
    lastVacuum: s.last_vacuum ? new Date(s.last_vacuum).toISOString() : null,
    relPages: Number(s.rel_pages ?? 0),
    relBytes: Number(s.rel_bytes ?? 0),
  };
}

export async function snapshot(q: Q): Promise<Snapshot> {
  const cols = await columns(q);
  const [pages, idx, st, lsn] = [
    await heapPages(q, cols),
    await indexes(q, cols),
    await stats(q),
    await q.query<{ lsn: string }>(`SELECT pg_current_wal_insert_lsn()::text AS lsn`),
  ];
  const ver = await q.query<{ v: string }>(`SELECT current_setting('server_version') AS v`);
  return {
    table: TABLE,
    serverVersion: ver.rows[0]?.v,
    columns: cols,
    pages,
    indexes: idx,
    stats: st,
    walInsertLsn: lsn.rows[0].lsn,
    takenAt: new Date().toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* WAL                                                                 */
/* ------------------------------------------------------------------ */

// Records not caused by the table change itself (snapshots for replicas, cache invalidation, ...)
const BACKGROUND = new Set([
  "Standby/RUNNING_XACTS",
  "Standby/INVALIDATIONS",
  "Transaction/INVALIDATION",
  "XLOG/NEXTOID",
  "XLOG/SWITCH",
]);

export async function walBetween(q: Q, start: string, end: string): Promise<WalRecord[]> {
  const cmp = await q.query<{ gt: boolean }>(`SELECT $2::pg_lsn > $1::pg_lsn AS gt`, [start, end]);
  if (!cmp.rows[0]?.gt) return [];
  const r = await q.query(
    `SELECT start_lsn::text, end_lsn::text, xid::text, resource_manager, record_type,
            record_length, main_data_length, fpi_length, description, block_ref
       FROM pg_get_wal_records_info($1::pg_lsn, $2::pg_lsn)
      ORDER BY start_lsn`,
    [start, end],
  );
  return r.rows.map((x) => {
    const key = `${x.resource_manager}/${x.record_type}`;
    return {
      startLsn: x.start_lsn,
      endLsn: x.end_lsn,
      xid: x.xid,
      rmgr: x.resource_manager,
      type: x.record_type,
      recordLength: Number(x.record_length),
      mainDataLength: Number(x.main_data_length),
      fpiLength: Number(x.fpi_length),
      description: x.description ?? "",
      blockRef: x.block_ref ?? "",
      background: BACKGROUND.has(key),
    };
  });
}
