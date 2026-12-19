import { tok, useTheme } from "@/lib/theme";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { HeapPage } from "@shared/types";
import { itemKey, type SnapshotDiff } from "@/lib/diff";
import { parseTid, tidKey } from "@/lib/format";
import { useHover } from "@/lib/hover";
import { EASE } from "@/lib/motion";
import { T, useStage } from "@/lib/stage";
import { useSimple } from "@/lib/view";
import { TupleCard } from "./TupleCard";

/** Above this many links, drawing all of them is noise: show only the hovered card's chain. */
const MAX_ALWAYS = 8;

type Arrow = { from: number; to: number; kind: "hot" | "redirect"; d: string; head: string; fresh: boolean };

/** cubic curve from the source card's right-top to the target card's left-top, bowing upward */
function curve(a: DOMRect, b: DOMRect, base: DOMRect) {
  const x1 = a.right - base.left - 18;
  const y1 = a.top - base.top + 16;
  const x2 = b.left - base.left + 18;
  const y2 = b.top - base.top + 16;
  const lift = Math.max(28, Math.abs(x2 - x1) * 0.18 + Math.abs(y2 - y1) * 0.25);
  // never bow above the grid: arcs must stay inside the tuple section
  const c1y = Math.max(Math.min(y1, y2) - lift, -10);
  const d = `M ${x1} ${y1} C ${x1 + (x2 - x1) * 0.25} ${c1y}, ${x1 + (x2 - x1) * 0.75} ${c1y}, ${x2} ${y2}`;
  const head = `M ${x2 - 5} ${y2 - 7} L ${x2} ${y2} L ${x2 + 5} ${y2 - 7}`;
  return { d, head };
}

export function TupleGrid({ page, diff, spotFor }: { page: HeapPage; diff: SnapshotDiff | null; spotFor: (key: string) => boolean }) {
  useTheme();
  const { seq, instant } = useStage();
  const { tid: hovered } = useHover();
  const wrap = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<number, HTMLDivElement>());
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const simple = useSimple();
  const [showAll, setShowAll] = useState(false);
  useEffect(() => setShowAll(false), [seq]);

  // Simple view: only the tuples this statement touched (or the first few before any run).
  const changed = page.items.filter((it) => diff?.items.has(itemKey(page.blkno, it.lp)));
  const PREVIEW = 3;
  const focused = simple && !showAll;
  const CAP = 6;
  const items = !focused ? page.items : changed.length ? changed.slice(0, CAP) : diff ? [] : page.items.slice(0, PREVIEW);
  const hiddenCount = page.items.length - items.length;

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const base = el.getBoundingClientRect();
      setBox({ w: base.width, h: base.height });
      const out: Arrow[] = [];
      for (const it of page.items) {
        let to: number | null = null;
        let kind: Arrow["kind"] = "hot";
        if (it.lpFlag === "redirect" && it.redirectTo != null) {
          to = it.redirectTo;
          kind = "redirect";
        } else if (it.lpFlag === "normal") {
          const n = parseTid(it.ctid);
          if (n && n.blk === page.blkno && n.off !== it.lp) to = n.off;
        }
        if (to == null) continue;
        const a = cards.current.get(it.lp);
        const b = cards.current.get(to);
        if (!a || !b) continue;
        const { d, head } = curve(a.getBoundingClientRect(), b.getBoundingClientRect(), base);
        const ch = diff?.items.get(itemKey(page.blkno, it.lp));
        out.push({ from: it.lp, to, kind, d, head, fresh: !!ch });
      }
      setArrows(out);
    };
    // measure after layout animations settle too
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const t = setTimeout(measure, 700);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, [page, diff, items.length]);

  const crowded = simple || arrows.length > MAX_ALWAYS;
  // Simple view draws no curves: hovering "→ lp N" outlines the target card instead.
  const shown = simple
    ? []
    : crowded
    ? arrows.filter((a) => hovered === tidKey(page.blkno, a.from) || hovered === tidKey(page.blkno, a.to))
    : arrows;

  return (
    <div ref={wrap} className="relative">
      {focused && hiddenCount > 0 ? (
        <div className="mb-2 flex items-center justify-between gap-3 font-mono text-[11px] text-faint">
          <span>
            {changed.length
              ? `${changed.length} tuple${changed.length === 1 ? "" : "s"} changed this step${changed.length > items.length ? ` · showing ${items.length}` : ""}`
              : diff
                ? "no tuples changed on this page"
                : `first ${items.length} of ${page.items.length} tuples`}
          </span>
          <button type="button" onClick={() => setShowAll(true)} className="underline decoration-rule-strong underline-offset-4 hover:text-bone">
            show all {page.items.length}
          </button>
        </div>
      ) : simple && showAll ? (
        <div className="mb-2 flex justify-end font-mono text-[11px] text-faint">
          <button type="button" onClick={() => setShowAll(false)} className="underline decoration-rule-strong underline-offset-4 hover:text-bone">
            show only what changed
          </button>
        </div>
      ) : null}
      {arrows.length > MAX_ALWAYS && !simple ? (
        <p className="mb-2 font-mono text-[11px] text-faint">
          {arrows.length} chain links on this page · hover a card to see where it points
        </p>
      ) : null}
      <div className="hairline" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
        {items.map((it) => (
          <TupleCard
            key={it.lp}
            ref={(el) => {
              if (el) cards.current.set(it.lp, el);
              else cards.current.delete(it.lp);
            }}
            blkno={page.blkno}
            item={it}
            change={diff?.items.get(itemKey(page.blkno, it.lp))}
            spot={spotFor(itemKey(page.blkno, it.lp))}
          />
        ))}
      </div>
      {shown.length ? (
        <svg className="pointer-events-none absolute inset-0 z-[2] overflow-visible" width={box.w} height={box.h} aria-hidden>
          {shown.map((a) => {
            const on = hovered === tidKey(page.blkno, a.from) || hovered === tidKey(page.blkno, a.to);
            const stroke = on ? tok("lemon") : a.kind === "redirect" ? tok("lemon", 0.45) : tok("lemon", 0.6);
            const key = `${a.from}-${a.to}-${a.fresh ? seq : 0}-${instant ? 1 : 0}`;
            const delay = crowded ? 0 : a.fresh ? T.cards + 0.3 : 0.2;
            return (
              <g key={key}>
                <motion.path
                  d={a.d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={on ? 1.5 : 1}
                  strokeDasharray={a.kind === "redirect" ? "3 3" : undefined}
                  initial={instant ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: instant ? 0 : 0.8, ease: EASE, delay: instant ? 0 : delay }}
                />
                <motion.path
                  d={a.head}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={on ? 1.5 : 1}
                  initial={instant ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: instant ? 0 : 0.2, delay: instant ? 0 : delay + 0.7 }}
                />
              </g>
            );
          })}
        </svg>
      ) : null}
    </div>
  );
}
