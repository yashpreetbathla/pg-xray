import type { RunResult } from "@shared/types";
import { useSimple } from "@/lib/view";

function cell(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export function ResultTable({ run }: { run: RunResult | null }) {
  const simple = useSimple();
  if (!run?.rows?.length) {
    if (run?.ok && run.command && !simple)
      return (
        <p className="font-mono text-[11px] text-faint">
          {run.command}
          {run.rowCount != null ? ` ${run.rowCount}` : ""} · {run.durationMs.toFixed(1)} ms
        </p>
      );
    return null;
  }
  const fields = run.fields?.length ? run.fields : Object.keys(run.rows[0]);
  return (
    <section aria-labelledby="rows-h">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="rows-h" className="flex items-baseline gap-2 text-[18px] leading-none">
          Rows returned <span className="font-mono text-[11px] tracking-normal text-faint">· result set</span>
        </h2>
        <span className="font-mono text-[11px] text-faint">
          {run.command} {run.rowCount ?? run.rows.length} · {run.durationMs.toFixed(1)} ms
        </span>
      </div>
      <div className="overflow-x-auto">
        <div
          role="table"
          className="hairline w-max min-w-full font-mono text-[11.5px] leading-[18px]"
          style={{ gridTemplateColumns: `repeat(${fields.length}, minmax(64px, auto))` }}
        >
          {fields.map((f) => (
            <div key={f} role="columnheader" className="px-2.5 py-1.5 text-[10px] uppercase tracking-[0.08em] text-faint">
              {f}
            </div>
          ))}
          {run.rows.map((row, ri) =>
            fields.map((f) => {
              const v = cell(row[f]);
              return (
                <div key={`${ri}-${f}`} role="cell" className={`px-2.5 py-1 ${v === "NULL" ? "text-faint" : "text-bone"}`}>
                  {v}
                </div>
              );
            }),
          )}
        </div>
      </div>
    </section>
  );
}
