import { forwardRef } from "react";
import { useSimple } from "@/lib/view";
import { motion } from "framer-motion";
import type { HeapItem } from "@shared/types";
import { EASE } from "@/lib/motion";
import { tupleState, type ItemChange } from "@/lib/diff";
import { isZeroXid, parseTid, tidKey } from "@/lib/format";
import { cardDomId, useHover } from "@/lib/hover";
import { T, useStage } from "@/lib/stage";
import { Term } from "./Term";

type Props = {
  blkno: number;
  item: HeapItem;
  change?: ItemChange;
  spot: boolean;
};

function Pill({ item }: { item: HeapItem }) {
  const st = tupleState(item);
  const base = "border px-1.5 font-mono text-[10px] leading-[16px] tracking-[0.04em]";
  switch (st) {
    case "live":
      return <span className={`${base} border-bone/70 text-bone`}>LIVE</span>;
    case "heapOnly":
      return <span className={`${base} border-lemon/70 text-lemon`}>LIVE · <Term k="heapOnly">HOT-only</Term></span>;
    case "dead":
      return <span className={`${base} border-rule-strong text-faint line-through`}><Term k="dead">DEAD</Term></span>;
    case "redirect":
      return <span className={`${base} border-lemon/50 text-lemon/80`}><Term k="redirect">REDIRECT</Term> → {item.redirectTo}</span>;
    case "lpdead":
      return <span className={`${base} border-rule text-faint`}>LP_DEAD</span>;
    default:
      return <span className={`${base} border-rule text-faint`}>UNUSED</span>;
  }
}

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-faint">{label}</span>
      <span className="truncate text-right">{children}</span>
    </div>
  );
}

function LinkChip({ blkno, target, label }: { blkno: number; target: number; label: string }) {
  const { setTid } = useHover();
  const k = tidKey(blkno, target);
  return (
    <button
      type="button"
      onMouseEnter={(e) => setTid(k, e.currentTarget)}
      onMouseLeave={() => setTid(null)}
      onFocus={(e) => setTid(k, e.currentTarget)}
      onBlur={() => setTid(null)}
      onClick={() => document.getElementById(cardDomId(k))?.scrollIntoView({ block: "nearest", behavior: "smooth" })}
      className="chip border-lemon/40 text-lemon/90 hover:border-lemon hover:text-lemon"
    >
      {label}
    </button>
  );
}

export const TupleCard = forwardRef<HTMLDivElement, Props>(function TupleCard({ blkno, item, change, spot }, ref) {
  const { seq, instant, focusing, spotlight } = useStage();
  const { tid: hovered, setTid } = useHover();
  const tupleBeat = focusing && [...spotlight].some((r) => r.startsWith("tuple"));
  const faded = tupleBeat && !spot;
  const k = tidKey(blkno, item.lp);
  const st = tupleState(item);
  const on = hovered === k;
  const next = parseTid(item.ctid);
  const chainTo = next && next.blk === blkno && next.off !== item.lp && item.lpFlag === "normal" ? next.off : null;
  const offPage = next && next.blk !== blkno && item.lpFlag === "normal" ? next : null;
  const dim = st === "dead" || st === "unused" || st === "lpdead";
  const f = item.flags;
  const simple = useSimple();

  return (
    <motion.div
      ref={ref}
      id={cardDomId(k)}
      layout={instant ? false : "position"}
      onMouseEnter={() => setTid(k)}
      onMouseLeave={() => setTid(null)}
      initial={instant ? false : { opacity: 0, filter: "blur(6px)", scale: 0.98 }}
      animate={{ opacity: faded ? 0.15 : 1, filter: "blur(0px)", scale: 1 }}
      transition={{ duration: instant ? 0 : 0.64, ease: EASE, delay: instant ? 0 : T.cards }}
      className={`relative flex ${simple ? "min-h-0" : "min-h-[150px]"} flex-col gap-2 p-3 font-mono text-[11.5px] leading-[18px] transition-colors duration-200 ${
        on ? "!bg-panel" : ""
      } ${spot ? "spotlight z-[1]" : ""}`}
      style={{ boxShadow: on ? "inset 0 0 0 1px rgb(var(--lemon))" : undefined }}
    >
      {/* changed this run: lemon outline that fades over 2.5s, plus a tiny pop */}
      {change === "changed" || change === "new" || change === "removed" ? (
        <motion.span
          key={`o-${seq}`}
          aria-hidden
          className="pointer-events-none absolute inset-0 border border-lemon"
          initial={{ opacity: instant ? 0 : 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: instant ? 0 : 2.5, ease: EASE, delay: instant ? 0 : T.cards }}
        />
      ) : null}
      {change === "changed" || change === "removed" ? (
        <motion.span
          key={`p-${seq}`}
          aria-hidden
          className="pointer-events-none absolute inset-0"
          initial={{ scale: instant ? 1 : 0.98 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, ease: EASE, delay: T.cards }}
        />
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] text-bone">
          <Term k="lp">lp</Term> {item.lp}
        </span>
        <Pill item={item} />
      </div>

      {item.lpFlag === "normal" ? (
        <div className={`space-y-0.5 ${dim ? "text-dim" : "text-bone/90"}`}>
          {/* ctid = this tuple's own address (what SELECT ctid shows); t_ctid = header pointer, shown only once it points elsewhere */}
          <Row label={<Term k="ctid">ctid</Term>}>({blkno},{item.lp})</Row>
          {next && (next.blk !== blkno || next.off !== item.lp) ? (
            <Row label={<Term k="tctid">t_ctid</Term>}>
              <span className="text-lemon/90">→ {item.ctid}</span>
            </Row>
          ) : null}
          <Row label={<Term k="xmin">xmin</Term>}>
            {item.xmin ?? "—"}
            {f.xminFrozen ? <span className="ml-1 text-lemon/80">❄</span> : null}
            {f.xminInvalid ? <span className="ml-1 text-faint">aborted</span> : null}
          </Row>
          <Row label={<Term k="xmax">xmax</Term>}>
            <span className={isZeroXid(item.xmax) ? "text-faint" : ""}>{isZeroXid(item.xmax) ? "—" : item.xmax}</span>
            {f.xmaxLockOnly ? <span className="ml-1 text-faint">lock</span> : null}
          </Row>
          {simple ? null : (
            <Row label="off · len">
              <span className="text-dim">
                {item.lpOff} · {item.lpLen}B
              </span>
            </Row>
          )}
        </div>
      ) : (
        <p className="text-[11px] leading-4 text-faint">
          {item.lpFlag === "redirect"
            ? "No tuple here — this slot forwards index lookups to the live end of the HOT chain."
            : item.lpFlag === "dead"
              ? "Tuple removed by pruning; the slot waits for VACUUM to clean the index entries."
              : "Empty slot — the next insert on this page can reuse it."}
        </p>
      )}

      {item.lpFlag === "normal" ? (
        <div className="flex flex-wrap gap-1">
          {f.hotUpdated ? <span className="chip border-lemon/50 text-lemon"><Term k="hot">HOT</Term> ↗</span> : null}
          {f.heapOnly ? <span className="chip border-lemon/50 text-lemon"><Term k="heapOnly">heap-only</Term></span> : null}
          {!simple && f.updated ? <span className="chip">updated</span> : null}
          {!simple && f.xminCommitted ? <span className="chip text-faint"><Term k="hint">hint</Term>: xmin committed</span> : null}
          {!simple && f.xmaxCommitted ? <span className="chip text-faint">hint: xmax committed</span> : null}
          {f.xminFrozen ? <span className="chip text-faint"><Term k="freeze">frozen</Term></span> : null}
        </div>
      ) : null}

      {item.values && simple ? (
        <div className={`mt-auto truncate border-t border-rule pt-2 ${dim ? "text-faint line-through decoration-faint/50" : "text-bone/90"}`}>
          {Object.values(item.values).slice(0, 2).map((v) => v ?? "NULL").join(" · ")}
        </div>
      ) : item.values ? (
        <div className={`mt-auto space-y-0.5 border-t border-rule pt-2 ${dim ? "text-faint line-through decoration-faint/50" : "text-dim"}`}>
          {Object.entries(item.values).map(([col, v]) => (
            <div key={col} className="truncate">
              <span className="text-faint">{col}</span> = <span className={dim ? "" : "text-bone/90"}>{v ?? "NULL"}</span>
            </div>
          ))}
        </div>
      ) : null}

      {chainTo != null || item.lpFlag === "redirect" || offPage ? (
        <div className="flex flex-wrap gap-1">
          {chainTo != null ? <LinkChip blkno={blkno} target={chainTo} label={simple ? `newer version → lp ${chainTo}` : `→ lp ${chainTo}`} /> : null}
          {item.lpFlag === "redirect" && item.redirectTo != null ? (
            <LinkChip blkno={blkno} target={item.redirectTo} label={`→ lp ${item.redirectTo}`} />
          ) : null}
          {offPage ? <span className="chip">→ page {offPage.blk}, lp {offPage.off}</span> : null}
        </div>
      ) : null}
    </motion.div>
  );
});
