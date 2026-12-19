import { AnimatePresence, motion } from "framer-motion";
import { useSimple } from "@/lib/view";
import type { HeapItem, HeapPage } from "@shared/types";
import { EASE } from "@/lib/motion";
import { itemKey, tupleState, type SnapshotDiff, type TupleState } from "@/lib/diff";
import { tidKey } from "@/lib/format";
import { useHover } from "@/lib/hover";
import { T, useStage } from "@/lib/stage";

const HEADER = 24;
const LP = 4;

type Props = { page: HeapPage; prevPage?: HeapPage; diff: SnapshotDiff | null };

function tupleClass(state: TupleState) {
  switch (state) {
    case "live":
      return "bg-tuple/85";
    case "heapOnly":
      return "bg-tuple border-t-2 border-lemon";
    case "dead":
      return "bg-dim/30 strike grayscale";
    default:
      return "bg-rule-strong";
  }
}

function lpClass(it: HeapItem) {
  switch (it.lpFlag) {
    case "normal":
      return "bg-rule-strong";
    case "redirect":
      return "bg-ground border border-lemon/60";
    case "dead":
      return "bg-dim/20 strike";
    default:
      return "bg-ground border border-rule";
  }
}

const pct = (n: number) => `${n}%`;

/** maps page bytes onto the "detail" strip where free space is collapsed into a fixed gap */
function detailScale(page: HeapPage) {
  const size = page.pageSize || 8192;
  const free = Math.max(0, page.upper - page.lower);
  const tail = Math.max(0, size - page.upper);
  const bytes = page.lower + tail || 1;
  const gap = free > 0 ? 16 : 0;
  const rest = 100 - gap;
  const leftPct = (page.lower / bytes) * rest;
  return {
    free,
    gap,
    leftPct,
    x: (b: number) => (b <= page.lower ? (b / bytes) * rest : leftPct + gap + ((b - page.upper) / bytes) * rest),
    w: (len: number) => (len / bytes) * rest,
  };
}

/** tiny deterministic PRNG so particles don't jump on re-render */
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function PageMap({ page, prevPage, diff }: Props) {
  const simple = useSimple();
  const stage = useStage();
  const { instant, seq, vacuum, playing } = stage;
  const { tid: hovered, setTid } = useHover();
  const size = page.pageSize || 8192;
  const tuples = page.items.filter((it) => it.lpFlag === "normal" && it.lpLen > 0);
  const change = (lp: number) => diff?.items.get(itemKey(page.blkno, lp));
  const sc = detailScale(page);
  const freeChanged = !!prevPage && prevPage.upper - prevPage.lower !== sc.free;
  const geoDelay = vacuum ? T.page + 0.75 : T.page;

  const t = (d = 0) => (instant ? { duration: 0 } : { duration: 0.64, ease: EASE, delay: d });
  const spring = (d = 0) =>
    instant ? { duration: 0 } : { type: "spring" as const, stiffness: 170, damping: 22, delay: d };

  const bind = (tid: string) => ({
    onMouseEnter: () => setTid(tid),
    onMouseLeave: () => setTid(null),
  });

  // dissolving dead tuples (present in prev page as tuples, gone now)
  const particles: { key: string; left: number; top: number; dx: number; dy: number; delay: number }[] = [];
  if (prevPage && diff && !instant) {
    const psc = detailScale(prevPage);
    for (const old of prevPage.items) {
      if (old.lpFlag !== "normal" || old.lpLen <= 0) continue;
      if (diff.items.get(itemKey(page.blkno, old.lp)) !== "removed") continue;
      const x0 = psc.x(old.lpOff);
      const w = psc.w(old.lpLen);
      const r = rng(old.lp * 7919 + seq);
      const n = Math.min(26, Math.max(8, Math.round(w * 2.5)));
      for (let i = 0; i < n; i++) {
        const left = x0 + r() * w;
        particles.push({
          key: `${old.lp}-${i}`,
          left,
          top: 10 + r() * 80,
          dx: (r() - 0.5) * 24,
          dy: -8 - r() * 26,
          delay: T.page + (left / 100) * 0.7 + r() * 0.12,
        });
      }
    }
  }

  return (
    <div className="select-none">
      {simple ? null : (
        <>
      {/* ---------- to scale: the whole 8 KB ---------- */}
      <div className="mb-1 flex justify-between font-mono text-[10px] text-faint">
        <span>to scale · {size} bytes</span>
        <span className="tabular">
          {Math.round((sc.free / size) * 100)}% free
          {page.special < size ? ` · special ${page.special}` : ""}
        </span>
      </div>
      <div className="relative h-4 overflow-hidden border border-rule-strong bg-ground" aria-hidden>
        <div className="absolute inset-y-0 left-0 bg-panel" style={{ width: pct((HEADER / size) * 100) }} />
        <motion.div
          className="absolute inset-y-0 bg-rule-strong"
          initial={false}
          animate={{ left: pct((HEADER / size) * 100), width: pct(((page.lower - HEADER) / size) * 100) }}
          transition={spring(geoDelay)}
        />
        <motion.div
          className={`hatch absolute inset-y-0 ${playing && freeChanged && !instant ? "hatch-move" : ""}`}
          initial={false}
          animate={{ left: pct((page.lower / size) * 100), width: pct((sc.free / size) * 100) }}
          transition={spring(geoDelay)}
        />
        <AnimatePresence initial={false}>
          {tuples.map((it) => {
            const k = tidKey(page.blkno, it.lp);
            return (
              <motion.div
                key={it.lp}
                className={`absolute inset-y-0 ${hovered === k ? "!bg-lemon" : tupleClass(tupleState(it))}`}
                initial={{ left: pct((it.lpOff / size) * 100), width: pct((it.lpLen / size) * 100), opacity: 0 }}
                animate={{ left: pct((it.lpOff / size) * 100), width: pct((it.lpLen / size) * 100), opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={t(T.page)}
              />
            );
          })}
        </AnimatePresence>
        {page.special < size ? (
          <div className="absolute inset-y-0 right-0 bg-panel" style={{ width: pct(((size - page.special) / size) * 100) }} />
        ) : null}
      </div>
      <div className="relative mt-1 h-4 font-mono text-[10px] text-faint" aria-hidden>
        {[0, 2048, 4096, 6144, 8192]
          .filter((b) => b <= size)
          .map((b) => (
            <span
              key={b}
              className="absolute top-0 flex flex-col items-center"
              style={{ left: pct((b / size) * 100), transform: b === 0 ? "none" : b >= size ? "translateX(-100%)" : "translateX(-50%)" }}
            >
              <span className="block h-1 w-px bg-rule-strong" />
              <span className="tabular">{b === 0 ? "0" : `${b / 1024}k`}</span>
            </span>
          ))}
      </div>

        </>
      )}

      {/* ---------- detail: header + line pointers ≈ free ≈ tuples ---------- */}
      {simple ? null : (
        <div className="mb-1 mt-3 flex justify-between font-mono text-[10px] text-faint">
          <span>header + line pointers →</span>
          <span>← tuples (newest at the low end)</span>
        </div>
      )}
      <div
        className="relative h-[72px] overflow-hidden border border-rule-strong bg-ground"
        role="img"
        aria-label={`Heap page ${page.blkno}: ${tuples.length} tuples, ${sc.free} bytes free`}
      >
        {/* page header */}
        <motion.div
          className="absolute inset-y-0 left-0 flex items-end bg-panel px-1 pb-1"
          initial={false}
          animate={{ width: pct(sc.w(HEADER)) }}
          transition={spring(geoDelay)}
          title="PageHeaderData — 24 bytes: pd_lsn, pd_checksum, pd_flags, pd_lower, pd_upper, pd_special, pd_pagesize_version, pd_prune_xid"
        >
          <span className="truncate font-mono text-[9.5px] text-faint">hdr</span>
        </motion.div>

        {/* line pointers — new ones slide out of the header */}
        <AnimatePresence initial={false}>
          {page.items.map((it, i) => {
            const k = tidKey(page.blkno, it.lp);
            const on = hovered === k || (it.lpFlag === "redirect" && hovered === tidKey(page.blkno, it.redirectTo ?? -1));
            const ch = change(it.lp);
            return (
              <motion.div
                key={`lp-${it.lp}`}
                {...bind(k)}
                title={`lp ${it.lp} · ${it.lpFlag}${it.lpFlag === "normal" ? ` → off ${it.lpOff}, len ${it.lpLen}` : ""}${it.redirectTo ? ` → lp ${it.redirectTo}` : ""}`}
                className={`absolute bottom-0 top-3 transition-colors duration-300 ${on ? "!border-lemon !bg-lemon" : lpClass(it)}`}
                style={{ boxShadow: "inset -1px 0 0 rgb(var(--ground))" }}
                initial={instant ? false : { left: pct(sc.x(HEADER)), width: pct(sc.w(LP)), opacity: 0 }}
                animate={{ left: pct(sc.x(HEADER + (it.lp - 1) * LP)), width: pct(sc.w(LP)), opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={instant ? { duration: 0 } : { duration: 0.7, ease: EASE, delay: geoDelay + (ch === "new" ? i * 0.02 : 0) }}
              >
                {ch === "new" || ch === "changed" ? (
                  <motion.span
                    key={seq}
                    className="absolute inset-0 bg-lemon"
                    initial={{ opacity: instant ? 0 : 1 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: instant ? 0 : 1.4, ease: EASE, delay: T.page + 0.3 }}
                  />
                ) : null}
              </motion.div>
            );
          })}
        </AnimatePresence>
        <motion.span
          className="pointer-events-none absolute top-0 font-mono text-[9px] leading-3 text-faint"
          initial={false}
          animate={{ left: pct(sc.x(HEADER)) }}
          transition={spring(geoDelay)}
        >
          lp
        </motion.span>

        {/* free space */}
        {sc.gap > 0 ? (
          <motion.div
            className={`hatch absolute inset-y-0 flex items-center justify-center border-x border-rule ${playing && freeChanged && !instant ? "hatch-move" : ""}`}
            initial={false}
            animate={{ left: pct(sc.leftPct), width: pct(sc.gap) }}
            transition={spring(geoDelay)}
          >
            <span className="bg-ground px-1 font-mono text-[10px] text-faint tabular">≈ {sc.free} B free ≈</span>
          </motion.div>
        ) : null}

        {/* tuples — new ones drop in from above at their byte offset */}
        <AnimatePresence initial={false}>
          {tuples.map((it) => {
            const st = tupleState(it);
            const k = tidKey(page.blkno, it.lp);
            const on = hovered === k;
            const ch = change(it.lp);
            const w = sc.w(it.lpLen);
            return (
              <motion.div
                key={`t-${it.lp}`}
                {...bind(k)}
                title={`lp ${it.lp} · off ${it.lpOff} · ${it.lpLen} B · xmin ${it.xmin} xmax ${it.xmax}`}
                className={`absolute inset-y-0 overflow-hidden transition-[background-color,filter] duration-700 ${tupleClass(st)}`}
                style={{ boxShadow: on ? "inset 0 0 0 1px rgb(var(--lemon)), 0 0 0 1px rgb(var(--lemon))" : "inset -1px 0 0 rgb(var(--ground))", zIndex: on ? 2 : 1 }}
                initial={instant ? false : { left: pct(sc.x(it.lpOff)), width: pct(w), y: -56, opacity: 0 }}
                animate={{ left: pct(sc.x(it.lpOff)), width: pct(w), y: 0, opacity: 1 }}
                exit={instant ? { opacity: 0 } : { opacity: 0, scaleY: 0.4, transition: { duration: 0.35, delay: T.page + 0.25 } }}
                transition={
                  instant
                    ? { duration: 0 }
                    : {
                        left: { type: "spring", stiffness: 170, damping: 22, delay: geoDelay },
                        width: { type: "spring", stiffness: 170, damping: 22, delay: geoDelay },
                        y: { type: "spring", stiffness: 320, damping: 14, delay: T.page },
                        opacity: { duration: 0.2, delay: T.page },
                      }
                }
              >
                {ch === "new" || ch === "changed" ? (
                  <motion.span
                    key={seq}
                    className="absolute inset-0 bg-lemon"
                    initial={{ opacity: instant ? 0 : ch === "new" ? 1 : 0.75 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: instant ? 0 : 1.6, ease: EASE, delay: T.page + 0.45 }}
                  />
                ) : null}
                {w > 3.2 ? (
                  <span
                    className={`relative flex h-full flex-col justify-between px-1 py-1 font-mono text-[9.5px] leading-3 ${
                      st === "dead" ? "text-dim" : "text-tuple-ink/70"
                    }`}
                  >
                    <span>{it.lp}</span>
                    {w > 6 ? <span className="opacity-70">{it.lpLen}B</span> : null}
                  </span>
                ) : null}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* VACUUM: dead tuples dissolve into 2px squares */}
        {particles.length ? (
          <div key={`p-${seq}`} className="pointer-events-none absolute inset-0 z-[3]" aria-hidden>
            {particles.map((p) => (
              <motion.i
                key={p.key}
                className="absolute block h-[2px] w-[2px] bg-dim"
                style={{ left: pct(p.left), top: pct(p.top) }}
                initial={{ opacity: 0, x: 0, y: 0 }}
                animate={{ opacity: [0, 1, 0], x: p.dx, y: p.dy }}
                transition={{ duration: 0.9, ease: EASE, delay: p.delay }}
              />
            ))}
          </div>
        ) : null}

        {/* VACUUM: a lemon scan line sweeps left → right */}
        {vacuum && !instant ? (
          <motion.div
            key={`scan-${seq}`}
            className="pointer-events-none absolute inset-y-0 z-[4] w-px bg-lemon shadow-[0_0_12px_2px_rgb(var(--lemon)/0.45)]"
            initial={{ left: "0%", opacity: 0 }}
            animate={{ left: "100%", opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.8, ease: "linear", delay: T.page, times: [0, 0.08, 0.9, 1] }}
            aria-hidden
          />
        ) : null}
      </div>
      <div className={`mt-1 flex justify-between font-mono text-[10px] text-faint tabular ${simple ? "hidden" : ""}`} aria-hidden>
        <span>0</span>
        <span>
          pd_lower {page.lower} <span className="text-rule-strong">|</span> pd_upper {page.upper}
        </span>
        <span>{size}</span>
      </div>
    </div>
  );
}

export function PageLegend() {
  const sw = "inline-block h-2.5 w-3.5 align-[-1px]";
  const simple = useSimple();
  if (simple)
    return (
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10.5px] text-faint">
        <span><i className={`${sw} bg-tuple/85`} /> row</span>
        <span><i className={`${sw} strike bg-dim/30`} /> dead row</span>
        <span><i className={`${sw} hatch border border-rule`} /> free space</span>
        <span><i className={`${sw} bg-lemon`} /> just changed</span>
      </div>
    );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10.5px] text-faint">
      <span><i className={`${sw} bg-panel`} /> header</span>
      <span><i className={`${sw} bg-rule-strong`} /> line pointer</span>
      <span><i className={`${sw} hatch border border-rule`} /> free</span>
      <span><i className={`${sw} bg-tuple/85`} /> visible tuple</span>
      <span><i className={`${sw} border-t-2 border-lemon bg-tuple`} /> heap-only (HOT)</span>
      <span><i className={`${sw} strike bg-dim/30`} /> dead, still on page</span>
      <span><i className={`${sw} bg-lemon`} /> changed this run</span>
    </div>
  );
}
