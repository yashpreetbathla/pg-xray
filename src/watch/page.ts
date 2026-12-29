import type { HeapItem, IndexInfo, Snapshot } from "@shared/types";

/** What the drawings need to know about one page. Always taken from a real one. */
export type RowV = { slot: number; name: string; score: string; email: string; xmin: string; xmax: string; next: number | null; dead: boolean; frozen: boolean };
export type SlotV = { n: number; kind: HeapItem["lpFlag"]; to: number | null };
export type PageV = { slots: SlotV[]; rows: RowV[]; free: number; others: number };
export type EntryV = { key: string; to: string };

const slotOf = (ctid: string | null, blkno: number) => {
  const m = /^\((\d+),(\d+)\)$/.exec(ctid ?? "");
  return m && Number(m[1]) === blkno ? Number(m[2]) : null;
};

export function pageOf(snap: Snapshot, blkno = 0): PageV {
  const page = snap.pages.find((p) => p.blkno === blkno);
  if (!page) return { slots: [], rows: [], free: 0, others: 0 };
  return {
    free: page.freeBytes,
    others: snap.pages.length - 1,
    slots: page.items.map((i) => ({ n: i.lp, kind: i.lpFlag, to: i.redirectTo })),
    rows: page.items
      .filter((i) => i.lpFlag === "normal")
      .sort((a, b) => b.lpOff - a.lpOff) // the first row sits at the very end of the page
      .map((i) => {
        const next = slotOf(i.ctid, blkno);
        return {
          slot: i.lp,
          name: i.values?.name ?? "",
          score: i.values?.score ?? "",
          email: i.values?.email ?? "",
          xmin: i.xmin ?? "",
          xmax: i.xmax ?? "0",
          next: next === i.lp ? null : next,
          dead: !i.visible,
          frozen: i.flags.xminFrozen,
        };
      }),
  };
}

export const entriesOf = (ix: IndexInfo): EntryV[] =>
  ix.pages.filter((p) => p.kind === "leaf" || p.kind === "root").flatMap((p) => p.items.filter((i) => !i.isPivot).flatMap((i) => i.heapTids.map((to) => ({ key: i.key, to }))));

export const newEntries = (before: Snapshot, after: Snapshot) =>
  after.indexes.reduce((sum, ix) => {
    const old = new Set((before.indexes.find((b) => b.name === ix.name)?.pages ?? []).flatMap((p) => p.items).flatMap((i) => i.heapTids.map((t) => `${i.key}|${t}`)));
    return sum + entriesOf(ix).filter((e) => !old.has(`${e.key}|${e.to}`)).length;
  }, 0);
