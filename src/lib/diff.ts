import type { HeapItem, IndexInfo, Snapshot } from "@shared/types";

export type ItemChange = "new" | "changed" | "removed";

export type SnapshotDiff = {
  /** keyed "blkno:lp" */
  items: Map<string, ItemChange>;
  /** keyed indexEntryKey(...) */
  indexNew: Set<string>;
  /** entries that turned dead this run */
  indexDied: Set<string>;
  newPages: Set<number>;
  /** keyed "blkno:lp" — xmax changed on a normal tuple */
  xmaxChanged: Set<string>;
  counts: {
    newItems: number;
    changed: number;
    removed: number;
    xmaxChanged: number;
    newLinePointers: number;
    freeBefore: number;
    freeAfter: number;
    deadBefore: number;
    deadAfter: number;
    indexNew: number;
  };
};

export const itemKey = (blkno: number, lp: number) => `${blkno}:${lp}`;
export const indexEntryKey = (index: string, key: string, tids: string[]) =>
  `${index}|${key}|${tids.join(" ")}`;

function sameFlags(a: HeapItem["flags"], b: HeapItem["flags"]) {
  return (Object.keys(a) as (keyof HeapItem["flags"])[]).every((k) => a[k] === b[k]);
}

function sameValues(a: HeapItem["values"], b: HeapItem["values"]) {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => a[k] === b[k]);
}

export function itemChanged(a: HeapItem, b: HeapItem) {
  return (
    a.xmin !== b.xmin ||
    a.xmax !== b.xmax ||
    a.ctid !== b.ctid ||
    a.lpFlag !== b.lpFlag ||
    a.redirectTo !== b.redirectTo ||
    !sameFlags(a.flags, b.flags) ||
    !sameValues(a.values, b.values)
  );
}

function indexEntries(indexes: IndexInfo[]) {
  const live = new Set<string>();
  const dead = new Set<string>();
  for (const ix of indexes)
    for (const p of ix.pages) {
      if (p.kind !== "leaf" && p.kind !== "root") continue;
      for (const it of p.items) {
        if (it.isPivot) continue;
        const k = indexEntryKey(ix.name, it.key, it.heapTids);
        (it.dead ? dead : live).add(k);
      }
    }
  return { live, dead };
}

const totalFree = (s: Snapshot) => s.pages.reduce((n, p) => n + p.freeBytes, 0);

export function diffSnapshots(before: Snapshot | null, after: Snapshot): SnapshotDiff {
  const items = new Map<string, ItemChange>();
  const indexNew = new Set<string>();
  const indexDied = new Set<string>();
  const newPages = new Set<number>();
  const xmaxChanged = new Set<string>();
  const counts = {
    newItems: 0,
    changed: 0,
    removed: 0,
    xmaxChanged: 0,
    newLinePointers: 0,
    freeBefore: before ? totalFree(before) : totalFree(after),
    freeAfter: totalFree(after),
    deadBefore: before?.stats.deadTuples ?? after.stats.deadTuples,
    deadAfter: after.stats.deadTuples,
    indexNew: 0,
  };
  if (!before) return { items, indexNew, indexDied, newPages, xmaxChanged, counts };

  const prev = new Map<string, HeapItem>();
  const prevPages = new Set(before.pages.map((p) => p.blkno));
  for (const p of before.pages) for (const it of p.items) prev.set(itemKey(p.blkno, it.lp), it);

  for (const page of after.pages) {
    if (!prevPages.has(page.blkno)) newPages.add(page.blkno);
    for (const it of page.items) {
      const k = itemKey(page.blkno, it.lp);
      const old = prev.get(k);
      if (!old) {
        items.set(k, "new");
        counts.newItems++;
        counts.newLinePointers++;
        continue;
      }
      const wasPresent = old.lpFlag === "normal" || old.lpFlag === "redirect";
      const gone = it.lpFlag === "unused" || it.lpFlag === "dead";
      if (old.lpFlag === "unused" && it.lpFlag === "normal") {
        // recycled line pointer: a brand new tuple in an old slot
        items.set(k, "new");
        counts.newItems++;
      } else if (wasPresent && gone) {
        items.set(k, "removed");
        counts.removed++;
      } else if (itemChanged(old, it)) {
        items.set(k, "changed");
        counts.changed++;
      }
      if ((old.xmax ?? "0") !== (it.xmax ?? "0") && it.lpFlag === "normal") {
        counts.xmaxChanged++;
        xmaxChanged.add(k);
      }
    }
  }

  const b = indexEntries(before.indexes);
  const a = indexEntries(after.indexes);
  for (const k of a.live) if (!b.live.has(k) && !b.dead.has(k)) indexNew.add(k);
  for (const k of a.dead) if (!b.dead.has(k)) indexDied.add(k);
  counts.indexNew = indexNew.size;

  return { items, indexNew, indexDied, newPages, xmaxChanged, counts };
}

/** visual state of a heap item, shared by PageMap and TupleCard */
export type TupleState = "live" | "dead" | "heapOnly" | "redirect" | "unused" | "lpdead";

export function tupleState(it: HeapItem): TupleState {
  if (it.lpFlag === "unused") return "unused";
  if (it.lpFlag === "redirect") return "redirect";
  if (it.lpFlag === "dead") return "lpdead";
  if (!it.visible) return "dead";
  if (it.flags.heapOnly) return "heapOnly";
  return "live";
}
