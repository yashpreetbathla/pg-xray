import { tok, useTheme } from "@/lib/theme";
import { useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import type { RunResult, WalRecord } from "@shared/types";
import { EASE } from "@/lib/motion";
import { fmtBytes } from "@/lib/format";
import { T, useStage } from "@/lib/stage";
import { Terminal } from "./Terminal";
import { Term } from "./Term";

const COLS = "grid-cols-[92px_1fr_48px_78px]";

function typeClass(r: WalRecord) {
  if (r.background) return "text-faint italic";
  if (r.rmgr.startsWith("Heap")) return "text-bone";
  if (r.rmgr === "Btree") return "text-dim";
  if (r.rmgr === "Transaction") return "text-lemon/70";
  return "text-dim";
}

/** terminal typewriter (34ms/char) via a stepped width animation — no per-char React state */
function Typed({ text, delay, instant }: { text: string; delay: number; instant: boolean }) {
  if (instant) return <>{text}</>;
  const style = {
    "--n": `${text.length}ch`,
    animation: `xr-type ${text.length * 34}ms steps(${text.length}, end) ${delay * 1000}ms both`,
  } as CSSProperties;
  return (
    <span className="inline-block max-w-full overflow-hidden whitespace-nowrap align-bottom" style={style}>
      {text}
    </span>
  );
}

function Row({ r, delay, spot }: { r: WalRecord; delay: number; spot: boolean }) {
  useTheme();
  const [open, setOpen] = useState(false);
  const { instant } = useStage();
  const label = `${r.rmgr}/${r.type}`;
  return (
    <motion.li
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: instant ? 0 : 0.12, delay: instant ? 0 : delay }}
      className={`relative ${spot ? "spotlight z-[1]" : ""}`}
      data-fpi={r.fpiLength > 0 || undefined}
    >
      {r.fpiLength > 0 && !instant ? (
        <span aria-hidden className="camera-flash pointer-events-none absolute inset-0" style={{ animationDelay: `${(delay + 0.15) * 1000}ms` }} />
      ) : null}
      <motion.span
        aria-hidden
        className="absolute inset-y-0 left-0 w-[2px]"
        initial={instant ? false : { backgroundColor: tok("lemon") }}
        animate={{ backgroundColor: open ? tok("lemon") : r.background ? tok("rule", 0.5) : tok("rule") }}
        transition={{ duration: instant ? 0 : 0.9, ease: EASE, delay: instant ? 0 : delay + 0.15 }}
      />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`relative grid w-full ${COLS} items-center gap-3 py-[5px] pl-4 pr-3 text-left font-mono text-[11.5px] leading-[18px] transition-colors duration-150 hover:bg-panel ${r.background ? "opacity-70" : ""}`}
      >
        <span className="truncate text-faint tabular">{r.startLsn}</span>
        <span className={`min-w-0 truncate ${typeClass(r)}`}>
          <Typed text={label} delay={delay} instant={instant} />
        </span>
        <span className="text-right text-faint tabular">{r.recordLength}</span>
        <span className="flex justify-end">
          {r.fpiLength > 0 ? (
            <span className="border border-lemon/70 px-1 text-[10px] leading-[15px] text-lemon tabular">FPI {fmtBytes(r.fpiLength)}</span>
          ) : null}
        </span>
      </button>
      {open ? (
        <motion.div
          initial={instant ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: instant ? 0 : 0.32, ease: EASE }}
          className="space-y-1 border-t border-rule bg-well px-4 py-2.5 font-mono text-[11px] leading-[17px] text-dim"
        >
          <div>
            <span className="text-faint">desc </span>
            {r.description || "—"}
          </div>
          <div className="break-all">
            <span className="text-faint">refs </span>
            {r.blockRef || "—"}
          </div>
          <div className="text-faint">
            xid {r.xid} · main {r.mainDataLength} B · end {r.endLsn}
            {r.background ? " · background (not caused by your statement)" : ""}
          </div>
        </motion.div>
      ) : null}
    </motion.li>
  );
}

export function WalStream({ run }: { run: RunResult | null }) {
  const { seq, instant, spotlight } = useStage();
  const [showBg, setShowBg] = useState(false);
  const wal = run?.wal;
  const fg = wal?.records.filter((r) => !r.background) ?? [];
  const bg = wal?.records.filter((r) => r.background) ?? [];
  const step = Math.min(0.07, 0.9 / Math.max(1, fg.length));
  const spotOf = (r: WalRecord) =>
    (spotlight.has("wal:fpi-hint") && r.rmgr === "XLOG" && r.type === "FPI_FOR_HINT") ||
    (spotlight.has("wal:fpi") && r.fpiLength > 0) ||
    (spotlight.has("wal:commit") && r.rmgr === "Transaction");

  return (
    <div id="wal-panel" className={spotlight.has("wal") ? "spotlight" : ""} key={spotlight.has("wal") ? `w-${seq}` : "w"}>
      <Terminal
        path="~/pg_wal"
        right={
          wal ? (
            <span className="font-mono text-[11px] text-faint tabular">
              <span className="text-bone">{fmtBytes(wal.bytes)}</span> · {wal.startLsn} → {wal.endLsn}
            </span>
          ) : null
        }
      >
        <div className={`grid ${COLS} gap-3 border-b border-rule py-1.5 pl-4 pr-3 font-mono text-[10px] uppercase tracking-[0.08em] text-faint`}>
          <span>
            start <Term k="lsn">lsn</Term>
          </span>
          <span>rmgr/type</span>
          <span className="text-right">len</span>
          <span className="text-right">
            <Term k="fpi">fpi</Term>
          </span>
        </div>
        {!wal ? (
          <p className="px-4 py-5 font-mono text-[12px] text-faint">
            waiting for a statement<span className="caret ml-0.5 inline-block h-3 w-1.5 translate-y-[2px] bg-faint" />
          </p>
        ) : wal.records.length === 0 ? (
          <p className="px-4 py-5 font-mono text-[12px] text-faint">0 records — nothing hit the log.</p>
        ) : (
          <div className="max-h-[380px] overflow-y-auto">
            <ol key={`${seq}-${instant ? 1 : 0}`} className="divide-y divide-rule/60">
              {fg.map((r, i) => (
                <Row key={`${r.startLsn}-${i}`} r={r} delay={T.wal + i * step} spot={spotOf(r)} />
              ))}
            </ol>
            {bg.length ? (
              <div className="border-t border-rule">
                <button
                  type="button"
                  onClick={() => setShowBg((s) => !s)}
                  aria-expanded={showBg}
                  className="w-full py-1.5 pl-4 pr-3 text-left font-mono text-[11px] italic text-faint hover:text-dim"
                >
                  {showBg ? "▾" : "▸"} {bg.length} background record{bg.length === 1 ? "" : "s"} — not caused by your statement
                </button>
                {showBg ? (
                  <ol className="divide-y divide-rule/40">
                    {bg.map((r, i) => (
                      <Row key={`bg-${r.startLsn}-${i}`} r={r} delay={0} spot={false} />
                    ))}
                  </ol>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </Terminal>
    </div>
  );
}
