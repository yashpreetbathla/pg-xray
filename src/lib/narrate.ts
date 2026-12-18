import type { RunResult, WalRecord } from "@shared/types";
import type { SnapshotDiff } from "./diff";
import { fmtBytes } from "./format";

export type InsightTone = "heap" | "index" | "xact" | "bg" | "diff" | "error" | "fpi";

export type Insight = {
  id: string;
  /** mono chip, usually rmgr/type */
  chip: string;
  text: string;
  tone: InsightTone;
};

const kind = (r: WalRecord) => `${r.rmgr}/${r.type}`;

function num(re: RegExp, s: string): number | null {
  const m = re.exec(s);
  return m ? Number(m[1]) : null;
}

function blkOf(r: WalRecord): number | null {
  return num(/\bblk\s+(\d+)/, r.blockRef);
}

/** offset of the *new* tuple described by a heap record */
function offOf(r: WalRecord): number | null {
  return num(/\bnew_off:\s*(\d+)/, r.description) ?? num(/(?:^|[\s,])off(?:set)?:?\s*(\d+)/, r.description);
}

function tidOf(r: WalRecord): string {
  const blk = blkOf(r);
  const off = offOf(r);
  return `(${blk ?? "?"},${off ?? "?"})`;
}

function oldTidOf(r: WalRecord): string | null {
  const off = num(/\bold_off:\s*(\d+)/, r.description);
  if (off == null) return null;
  // non-HOT updates may reference two blocks; old tuple is the last blkref
  const blks = [...r.blockRef.matchAll(/\bblk\s+(\d+)/g)].map((m) => Number(m[1]));
  const blk = blks.length > 1 ? blks[blks.length - 1] : (blks[0] ?? "?");
  return `(${blk},${off})`;
}

function list(tids: string[], max = 4) {
  return tids.length <= max ? tids.join(", ") : `${tids.slice(0, max).join(", ")} …`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function sumField(recs: WalRecord[], field: string) {
  const re = new RegExp(`\\b${field}:\\s*(\\d+)`);
  return recs.reduce((n, r) => n + (num(re, r.description) ?? 0), 0);
}

export function narrate(run: RunResult, diff: SnapshotDiff): Insight[] {
  const out: Insight[] = [];
  const push = (chip: string, text: string, tone: InsightTone) =>
    out.push({ id: `${out.length}-${chip}`, chip, text, tone });

  if (!run.ok) {
    push("ERROR", `The statement failed: ${run.error ?? "unknown error"} — anything it wrote is rolled back but may still sit on the page as an aborted tuple.`, "error");
  }

  const records = run.wal.records;
  const fg = records.filter((r) => !r.background);

  if (records.length === 0) {
    push("∅ WAL", "No WAL written — reads don't change pages (unless they set hint bits).", "bg");
  }

  // group by rmgr/type, keeping first-appearance order
  const groups = new Map<string, WalRecord[]>();
  for (const r of records) {
    const k = kind(r);
    const g = groups.get(k);
    if (g) g.push(r);
    else groups.set(k, [r]);
  }

  const has = (pred: (k: string) => boolean) => [...groups.keys()].some(pred);
  const isVacuumish = (k: string) =>
    /^Heap2\/(VACUUM|PRUNE_VACUUM)/.test(k) || /^Btree\/(VACUUM|DELETE|BOTTOMUP)/.test(k);
  const vacuumRun = has(isVacuumish);
  const heapUpdate = groups.get("Heap/UPDATE") ?? groups.get("Heap/UPDATE+INIT");
  const leafInserts = groups.get("Btree/INSERT_LEAF")?.length ?? 0;
  let vacuumDone = false;

  for (const [k, recs] of groups) {
    const n = recs.length;
    const [rmgr, type] = k.split("/");
    const bg = recs.every((r) => r.background);

    if (rmgr === "Heap" && type.startsWith("INSERT")) {
      const tids = recs.map(tidOf);
      push(k, `${n === 1 ? "New tuple" : plural(n, "new tuple")} written at ${list(tids)}; xmin = ${recs[0].xid}.`, "heap");
    } else if (k === "Heap2/MULTI_INSERT" || k === "Heap2/MULTI_INSERT+INIT") {
      const ntuples = sumField(recs, "ntuples");
      push(k, `Batch insert: ${ntuples ? plural(ntuples, "tuple") : "several tuples"} written with a single WAL record per page; xmin = ${recs[0].xid}.`, "heap");
    } else if (rmgr === "Heap" && type.startsWith("HOT_UPDATE")) {
      const pairs = recs.map((r) => `${oldTidOf(r) ?? "?"} → ${tidOf(r)}`);
      push(k, `HOT update${n > 1 ? ` ×${n}` : ""} (${list(pairs, 3)}): new version stored on the same page, no index entries written — old tuple gets HEAP_HOT_UPDATED, new one is HEAP_ONLY.`, "heap");
    } else if (rmgr === "Heap" && type.startsWith("UPDATE")) {
      const pairs = recs.map((r) => `${oldTidOf(r) ?? "?"} → ${tidOf(r)}`);
      push(k, `Regular update${n > 1 ? ` ×${n}` : ""} (${list(pairs, 3)}): new version + a new entry in every index${leafInserts ? ` (${plural(leafInserts, "Btree/INSERT_LEAF record")})` : ""}.`, "heap");
    } else if (k === "Heap/DELETE") {
      push(k, `Delete only stamps xmax on ${plural(n, "tuple")} (${list(recs.map(tidOf))}) — the tuple stays on the page until VACUUM.`, "heap");
    } else if (k === "Heap/LOCK" || k === "Heap2/LOCK_UPDATED") {
      push(k, `Row lock on ${list(recs.map(tidOf))}: xmax is set with a lock-only bit — the row is not deleted.`, "heap");
    } else if (k === "Heap/INPLACE") {
      push(k, `${plural(n, "in-place catalog update")} (e.g. pg_class relpages/reltuples) — overwritten without a new tuple version.`, "bg");
    } else if (k === "Heap/CONFIRM" || k === "Heap/TRUNCATE") {
      push(k, `${k}: ${recs[0].description || "heap housekeeping"}.`, "heap");
    } else if (rmgr === "Heap2" && type.startsWith("PRUNE") && !vacuumRun) {
      const redirected = sumField(recs, "nredirected");
      const dead = sumField(recs, "ndead");
      const unused = sumField(recs, "nunused");
      const detail = redirected + dead + unused > 0 ? ` (${redirected} redirected, ${dead} dead, ${unused} unused)` : "";
      push(k, `Page pruned: dead HOT versions removed, line pointers redirected/marked dead${detail}.`, "heap");
    } else if (isVacuumish(k)) {
      if (vacuumDone) continue;
      vacuumDone = true;
      const vrecs = records.filter((r) => isVacuumish(kind(r)));
      const reclaimed = Math.max(diff.counts.removed, sumField(vrecs.filter((r) => r.rmgr === "Heap2"), "nunused"));
      const btree = vrecs.filter((r) => r.rmgr === "Btree");
      const removedIdx = btree.reduce((s, r) => s + (num(/\bndeleted:\s*(\d+)/, r.description) ?? 0), 0);
      push(
        btree.length ? "Heap2+Btree/VACUUM" : k,
        `VACUUM reclaimed ${plural(reclaimed, "line pointer")}${btree.length ? ` and removed ${removedIdx ? plural(removedIdx, "index entry", "index entries") : "index entries"} (${plural(btree.length, "Btree record")})` : ""}.`,
        "heap",
      );
    } else if (k === "Heap2/VISIBLE") {
      push(k, `Visibility map: ${n === 1 ? "page" : plural(n, "page")} marked all-visible (index-only scans can skip the heap).`, "heap");
    } else if (k === "Heap2/FREEZE_PAGE") {
      push(k, "Tuples frozen: their xmin is now treated as infinitely old, safe from xid wraparound.", "heap");
    } else if (k === "Heap2/NEW_CID") {
      push(k, "Logical-decoding bookkeeping for catalog changes.", "bg");
    } else if (k === "Btree/INSERT_LEAF") {
      if (heapUpdate) continue; // already explained by the UPDATE insight
      push(k, `${plural(n, "index leaf entry", "index leaf entries")} written — every index gets a pointer to each new heap tuple.`, "index");
    } else if (rmgr === "Btree" && type.startsWith("SPLIT")) {
      push(k, `Index page split: a full leaf page was divided in two and the parent got a new downlink.`, "index");
    } else if (rmgr === "Btree" && (type === "NEWROOT" || type === "INSERT_UPPER")) {
      push(k, `The btree grew upward: ${type === "NEWROOT" ? "a new root page" : "a new downlink in an internal page"}.`, "index");
    } else if (rmgr === "Btree" && type === "DEDUP") {
      push(k, "Btree deduplication merged duplicate keys into a posting list to save space.", "index");
    } else if (k === "XLOG/FPI_FOR_HINT") {
      push(k, "Setting hint bits after a checkpoint forced a full-page image (that's why SELECTs can write WAL).", "fpi");
    } else if (k === "XLOG/FPI") {
      push(k, `${plural(n, "full-page image")} logged directly (e.g. a freshly built or rewritten page).`, "fpi");
    } else if (k === "Transaction/COMMIT") {
      push(k, `Commit record makes the change durable${recs[0].xid && recs[0].xid !== "0" ? ` — xid ${recs[0].xid} is now committed in pg_xact` : ""}.`, "xact");
    } else if (k === "Transaction/ABORT") {
      push(k, "Abort record: the transaction rolled back — its tuples stay on the page but are invisible to everyone.", "xact");
    } else if (rmgr === "XLOG" && type.startsWith("CHECKPOINT")) {
      push(k, "Checkpoint: dirty pages flushed to disk — the next change to each page will log a full-page image.", "bg");
    } else if (k === "Standby/RUNNING_XACTS") {
      push(k, "Background: periodic snapshot of running transactions (not caused by your statement).", "bg");
    } else if (rmgr === "Storage" && type === "CREATE") {
      push(k, `${plural(n, "relation file")} created on disk (new relfilenode).`, "heap");
    } else if (rmgr === "Storage" && type === "TRUNCATE") {
      push(k, "Relation truncated: empty pages at the end of the file were given back to the OS.", "heap");
    } else {
      const desc = recs[0].description?.trim();
      push(k, `${n > 1 ? `${n} records` : "One record"}${desc ? `: ${desc.length > 90 ? `${desc.slice(0, 90)}…` : desc}` : ""}.`, bg ? "bg" : "heap");
    }
  }

  // full-page images, aggregated
  const fpis = fg.filter((r) => r.fpiLength > 0 && kind(r) !== "XLOG/FPI_FOR_HINT" && kind(r) !== "XLOG/FPI");
  if (fpis.length) {
    const bytes = fpis.reduce((s, r) => s + r.fpiLength, 0);
    push(
      "FPI",
      `Full-page image logged${fpis.length > 1 ? ` for ${fpis.length} pages` : ""} (first change to ${fpis.length > 1 ? "each" : "this"} page since the last CHECKPOINT) — ${fmtBytes(bytes)}.`,
      "fpi",
    );
  }

  // diff-based observations
  const c = diff.counts;
  if (c.xmaxChanged > 0) {
    push("xmax", `${plural(c.xmaxChanged, "tuple")} got a new xmax — that's how a version is marked superseded, deleted or locked.`, "diff");
  }
  if (c.newLinePointers > 0) {
    push("lp", `${plural(c.newLinePointers, "new line pointer")} appended — pd_lower grew by ${c.newLinePointers * 4} bytes.`, "diff");
  }
  const freeDelta = c.freeAfter - c.freeBefore;
  if (freeDelta !== 0) {
    push(
      "free",
      `Page free space ${freeDelta > 0 ? "grew" : "shrank"} by ${Math.abs(freeDelta)} bytes (${c.freeBefore} → ${c.freeAfter})${freeDelta > 0 ? " — space was reclaimed and the page compacted" : ""}.`,
      "diff",
    );
  }
  const deadDelta = c.deadAfter - c.deadBefore;
  if (deadDelta !== 0) {
    push("n_dead_tup", `Dead tuples ${deadDelta > 0 ? "up" : "down"} ${Math.abs(deadDelta)} (${c.deadBefore} → ${c.deadAfter}).`, "diff");
  }
  if (c.indexNew > 0 && !groups.has("Btree/INSERT_LEAF")) {
    push("index", `${plural(c.indexNew, "new index entry", "new index entries")} appeared.`, "index");
  }

  return out;
}
