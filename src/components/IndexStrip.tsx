import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import type { IndexInfo, IndexItem } from "@shared/types";
import { indexEntryKey, type SnapshotDiff } from "@/lib/diff";
import { tidKeyFromCtid } from "@/lib/format";
import { useHover } from "@/lib/hover";
import { EASE } from "@/lib/motion";
import { T, useStage } from "@/lib/stage";
import { Term } from "./Term";

function Entry({ it, isNew, died, spot }: { it: IndexItem; isNew: boolean; died: boolean; spot: boolean }) {
  const { tid: hovered, setTid } = useHover();
  const { instant, seq } = useStage();
  const tids = it.heapTids.map((t) => tidKeyFromCtid(t)).filter((t): t is string => !!t);
  const on = hovered != null && tids.includes(hovered);
  return (
    <motion.li
      layout={instant ? false : "position"}
      initial={instant ? false : { opacity: 0, x: -14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: instant ? 0 : 0.64, ease: EASE, delay: instant ? 0 : isNew ? T.page + 0.2 : 0 }}
      className="relative"
    >
      <button
        type="button"
        onMouseEnter={(e) => setTid(tids[0] ?? null, e.currentTarget)}
        onMouseLeave={() => setTid(null)}
        onFocus={(e) => setTid(tids[0] ?? null, e.currentTarget)}
        onBlur={() => setTid(null)}
        className={`relative flex flex-col items-start border px-2 py-1 text-left font-mono text-[11px] leading-[16px] transition-[border-color,background-color,box-shadow] duration-200 ${
          on
            ? "border-lemon bg-lemon/10 shadow-[0_0_14px_rgba(251,255,201,0.25)]"
            : it.dead
              ? "border-rule text-faint"
              : "border-rule-strong"
        } ${spot ? "spotlight" : ""}`}
        title={it.dead ? "LP_DEAD: known-dead entry, removable" : `key ${it.key}`}
      >
        <span className={`${it.dead ? "text-faint line-through" : on ? "text-lemon" : "text-bone"} max-w-[180px] truncate`}>{it.key}</span>
        <span className={on ? "text-lemon/80" : "text-faint"}>→ {it.heapTids.join(" ")}</span>
        {it.heapTids.length > 1 ? <span className="text-[9.5px] text-faint"><Term k="posting">posting list</Term></span> : null}
        {isNew || died ? (
          <motion.span
            key={seq}
            aria-hidden
            className="pointer-events-none absolute inset-0 border border-lemon"
            initial={{ opacity: instant ? 0 : 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: instant ? 0 : 2.5, ease: EASE, delay: instant ? 0 : T.page + 0.4 }}
          />
        ) : null}
      </button>
    </motion.li>
  );
}

export function IndexStrip({ ix, diff, spotNew }: { ix: IndexInfo; diff: SnapshotDiff | null; spotNew: boolean }) {
  const { hotNoIndex, seq, instant } = useStage();
  const leaves = ix.pages.filter((p) => p.kind === "leaf" || p.kind === "root");
  const entries = leaves.flatMap((p) => p.items.filter((i) => !i.isPivot).map((it) => ({ it, page: p.blkno })));
  const internal = ix.pages.filter((p) => p.kind === "internal" || (p.kind === "root" && p.level > 0));
  return (
    <div className="relative">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-[14px] tracking-head text-bone">{ix.name}</span>
          <span className="font-mono text-[11px] text-faint">({ix.column}){ix.isPrimary ? " · primary key" : ""}</span>
        </div>
        <span className="font-mono text-[10.5px] text-faint">
          {entries.length} entries · {leaves.length} <Term k="leaf">leaf</Term> page{leaves.length === 1 ? "" : "s"}
          {internal.length ? ` · ${internal.length} internal` : ""}
        </span>
      </div>
      <div key={hotNoIndex && !instant ? `sh-${seq}` : "s"} className={`relative overflow-hidden border border-rule bg-well/60 p-2 ${hotNoIndex && !instant ? "shimmer" : ""}`}>
        <LayoutGroup id={ix.name}>
          <ul className="flex flex-wrap gap-1.5">
            <AnimatePresence initial={false}>
              {entries.map(({ it }) => {
                const k = indexEntryKey(ix.name, it.key, it.heapTids);
                const isNew = !!diff?.indexNew.has(k);
                return (
                  <Entry
                    key={`${it.key}|${it.heapTids.join(" ")}`}
                    it={it}
                    isNew={isNew}
                    died={!!diff?.indexDied.has(k)}
                    spot={spotNew && isNew}
                  />
                );
              })}
            </AnimatePresence>
          </ul>
        </LayoutGroup>
      </div>
    </div>
  );
}
