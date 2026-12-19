import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { GLOSSARY, segmentText } from "@/lib/glossary";
import { EASE } from "@/lib/motion";

/** A glossary term: dotted underline, tooltip on hover AND keyboard focus. */
export function Term({ k, children, className = "" }: { k: string; children?: ReactNode; className?: string }) {
  const entry = GLOSSARY[k];
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; above: boolean } | null>(null);

  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const above = r.bottom + 140 > window.innerHeight;
    const x = Math.min(Math.max(8, r.left), window.innerWidth - 256);
    setPos({ x, y: above ? r.top - 8 : r.bottom + 8, above });
  }, [open]);

  if (!entry) return <>{children}</>;
  return (
    <>
      <span
        ref={ref}
        tabIndex={0}
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className={`cursor-help underline decoration-faint/70 decoration-dotted underline-offset-[3px] outline-none focus-visible:outline-1 focus-visible:outline-lemon ${className}`}
      >
        {children ?? entry.term}
      </span>
      {createPortal(
        <AnimatePresence>
          {open && pos ? (
            <motion.div
              id={id}
              role="tooltip"
              initial={{ opacity: 0, y: pos.above ? 4 : -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE }}
              className="pointer-events-none fixed z-[60] w-max max-w-[240px] border border-rule-strong bg-well px-3 py-2.5 text-left shadow-[0_8px_24px_rgb(var(--ground)/0.6)]"
              style={{ left: pos.x, top: pos.y, transform: pos.above ? "translateY(-100%)" : undefined }}
            >
              <div className="mb-1 font-mono text-[11px] text-lemon">{entry.term}</div>
              <div className="font-sans text-[12px] font-normal not-italic leading-[17px] tracking-normal text-dim">{entry.def}</div>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

/** Renders plain text with glossary terms auto-wrapped (first occurrence each). */
export function Glossed({ text }: { text: string }) {
  return (
    <>
      {segmentText(text).map((s, i) =>
        typeof s === "string" ? (
          <span key={i}>{s}</span>
        ) : (
          <Term key={i} k={s.key}>
            {s.text}
          </Term>
        ),
      )}
    </>
  );
}
