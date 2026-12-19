import { useLayoutEffect, useState } from "react";
import { motion } from "framer-motion";
import type { RunResult } from "@shared/types";
import { EASE } from "@/lib/motion";
import { T, useStage } from "@/lib/stage";

type Flight = { id: string; kind: "send" | "fpi"; x0: number; y0: number; x1: number; y1: number; delay: number; label?: string };

const center = (el: Element | null) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
};

/**
 * One-shot "flights" per run:
 *  - send: a lemon pulse travels from the button that ran the SQL to the right column
 *  - fpi: an 8 KB ghost page flies from the heap page into the WAL panel per full-page image
 */
export function Flights({ run, origin }: { run: RunResult | null; origin: HTMLElement | null }) {
  const { seq, instant } = useStage();
  const [flights, setFlights] = useState<Flight[]>([]);

  useLayoutEffect(() => {
    if (!run || instant || seq === 0) return setFlights([]);
    const out: Flight[] = [];
    const from = center(origin && document.body.contains(origin) ? origin : document.getElementById("run-button"));
    const right = document.getElementById("right-col");
    if (from && right) {
      const rr = right.getBoundingClientRect();
      out.push({ id: "send", kind: "send", x0: from.x, y0: from.y, x1: rr.left + 40, y1: Math.max(rr.top + 60, Math.min(from.y, rr.top + 160)), delay: T.send });
    }
    const wal = center(document.getElementById("wal-panel"));
    if (wal) {
      run.wal.records
        .filter((r) => r.fpiLength > 0)
        .slice(0, 3)
        .forEach((r, i) => {
          const blk = Number(/\bblk\s+(\d+)/.exec(r.blockRef)?.[1] ?? 0);
          const src = center(document.getElementById(`pagemap-${blk}`)) ?? center(right);
          if (!src) return;
          out.push({
            id: `fpi-${i}`,
            kind: "fpi",
            x0: src.x,
            y0: src.y,
            x1: wal.r.left + wal.r.width * 0.75,
            y1: Math.min(wal.r.top + 70, window.innerHeight - 40),
            delay: T.wal + 0.15 + i * 0.12,
            label: `${(r.fpiLength / 1024).toFixed(1)} kB`,
          });
        });
    }
    setFlights(out);
    const t = setTimeout(() => setFlights([]), 1800);
    return () => clearTimeout(t);
  }, [seq, instant]);

  if (!flights.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-40" aria-hidden key={seq}>
      {flights.map((f) =>
        f.kind === "send" ? (
          <motion.div
            key={f.id}
            className="absolute left-0 top-0 h-2 w-2 bg-lemon shadow-[0_0_16px_4px_rgb(var(--lemon)/0.45)]"
            initial={{ x: f.x0 - 4, y: f.y0 - 4, opacity: 0, scale: 0.6 }}
            animate={{ x: [0, 0.15, 0.8, 1].map((k) => f.x0 - 4 + (f.x1 - f.x0) * k), y: [0, 0.15, 0.8, 1].map((k) => f.y0 - 4 + (f.y1 - f.y0) * k), opacity: [0, 1, 1, 0], scale: [0.6, 1.2, 1, 0.4] }}
            transition={{ duration: 0.55, ease: EASE, delay: f.delay, times: [0, 0.15, 0.8, 1] }}
          />
        ) : (
          <motion.div
            key={f.id}
            className="absolute left-0 top-0 flex h-[44px] w-[88px] items-center justify-center border border-lemon/80 bg-lemon/10 font-mono text-[10px] text-lemon"
            initial={{ x: f.x0 - 44, y: f.y0 - 22, opacity: 0, scale: 1 }}
            animate={{ x: f.x1 - 44, y: f.y1 - 22, opacity: [0, 0.9, 0.9, 0], scale: [1, 1, 0.5] }}
            transition={{ duration: 0.75, ease: EASE, delay: f.delay }}
          >
            8 KB page · {f.label}
          </motion.div>
        ),
      )}
    </div>
  );
}
