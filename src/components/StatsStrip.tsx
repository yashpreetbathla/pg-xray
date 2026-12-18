import type { Snapshot } from "@shared/types";
import type { RegionId } from "@/lib/lessons";
import { useStage } from "@/lib/stage";
import { useSimple } from "@/lib/view";
import { Odometer, FloatDelta } from "./Odometer";
import { Term } from "./Term";
import type { ReactNode } from "react";

type Cell = { label: ReactNode; key: string; value: number; unit?: string; hint: string; spot?: RegionId };

export function StatsStrip({ snapshot, walBytes }: { snapshot: Snapshot; walBytes: number | null }) {
  const { spotlight, seq, focusing } = useStage();
  const s = snapshot.stats;
  const free = snapshot.pages.reduce((n, p) => n + p.freeBytes, 0);
  const simple = useSimple();
  const all: Cell[] = [
    { key: "live", label: "live rows", value: s.liveTuples, hint: "n_live_tup" },
    { key: "dead", label: <Term k="dead">dead tuples</Term>, value: s.deadTuples, hint: "waiting for VACUUM", spot: "stats:dead" },
    { key: "hot", label: <Term k="hot">HOT updates</Term>, value: s.hotUpdates, hint: `of ${s.updates} updates`, spot: "stats:hot" },
    { key: "pages", label: "heap pages", value: snapshot.pages.length || s.relPages, hint: `${s.relBytes} B on disk`, spot: "stats:pages" },
    { key: "wal", label: <>last run <Term k="wal">WAL</Term></>, value: walBytes ?? 0, unit: "B", hint: walBytes == null ? "no run yet" : "bytes logged" },
    { key: "free", label: "free space", value: free, unit: "B", hint: "Σ upper − lower" },
  ];
  // Simple view: the four numbers the lessons actually talk about.
  const cells = simple ? all.filter((c) => ["live", "dead", "hot", "pages"].includes(c.key)) : all;
  return (
    <div className={`hairline ${simple ? "grid-cols-2 xl:grid-cols-4" : "grid-cols-3 xl:grid-cols-6"}`}>
      {cells.map((c) => (
        <div
          key={c.key}
          style={{ opacity: focusing && !(c.spot && spotlight.has(c.spot)) ? 0.15 : 1, transition: "opacity .55s cubic-bezier(.23,1,.32,1)" }}
          className={`relative flex min-w-0 flex-col gap-1.5 px-4 pb-3.5 pt-3 ${c.spot && spotlight.has(c.spot) ? "spotlight z-[1]" : ""}`}
          data-seq={seq}
        >
          <div className="relative min-h-4 pr-6">
            <span className="eyebrow block leading-tight">{c.label}</span>
            <span className="absolute right-0 top-0">
              <FloatDelta value={c.value} />
            </span>
          </div>
          <div className="flex items-baseline text-[34px] font-light leading-none tracking-head text-bone">
            <Odometer value={c.value} />
            {c.unit ? <span className="ml-1 text-[14px] font-normal tracking-normal text-faint">{c.unit}</span> : null}
          </div>
          {simple ? null : <span className="font-mono text-[10.5px] leading-tight text-faint">{c.hint}</span>}
        </div>
      ))}
    </div>
  );
}
