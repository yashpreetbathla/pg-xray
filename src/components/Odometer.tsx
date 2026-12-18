import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";

const DIGITS = "0123456789";

/** One rolling digit column: 0–9 stacked, translated to the current digit. */
function Digit({ d, instant }: { d: number; instant: boolean }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.58em] overflow-hidden align-top">
      <motion.span
        className="absolute left-0 top-0 flex flex-col"
        initial={false}
        animate={{ y: `${-d}em` }}
        transition={instant ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 20, mass: 0.9 }}
      >
        {DIGITS.split("").map((c) => (
          <span key={c} className="block h-[1em] leading-[1em]">
            {c}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/** Odometer: digit columns keyed from the right so new magnitudes slide in. */
export function Odometer({ value }: { value: number }) {
  const reduce = !!useReducedMotion();
  const str = String(Math.max(0, Math.round(value)));
  const chars = str.split("");
  return (
    <span className="inline-flex leading-none tabular" aria-label={str}>
      <AnimatePresence initial={false} mode="popLayout">
        {chars.map((c, i) => {
          const fromRight = chars.length - i;
          return (
            <motion.span
              key={fromRight}
              layout={!reduce}
              initial={reduce ? false : { opacity: 0, y: "-0.4em" }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: "0.4em" }}
              transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
              className="inline-block"
              aria-hidden
            >
              <Digit d={Number(c)} instant={reduce} />
            </motion.span>
          );
        })}
      </AnimatePresence>
    </span>
  );
}

/** "+2" / "−1" in lemon: floats up and fades over ~2s whenever value changes. */
export function FloatDelta({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const prev = useRef(value);
  const [items, setItems] = useState<{ d: number; k: number }[]>([]);

  useEffect(() => {
    const d = value - prev.current;
    prev.current = value;
    if (d === 0) return;
    const k = performance.now();
    setItems((xs) => [...xs, { d, k }]);
    const t = setTimeout(() => setItems((xs) => xs.filter((x) => x.k !== k)), 2200);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <span className="relative inline-block h-4 min-w-[2rem]">
      <AnimatePresence>
        {items.map(({ d, k }) => (
          <motion.span
            key={k}
            initial={{ opacity: 0, y: reduce ? 0 : 6 }}
            animate={{ opacity: [0, 1, 1, 0], y: reduce ? 0 : [6, 0, -4, -14] }}
            transition={{ duration: reduce ? 0 : 2.1, times: [0, 0.12, 0.7, 1], ease: EASE }}
            className="absolute right-0 top-0 border border-lemon/70 px-1 font-mono text-[10.5px] leading-[14px] text-lemon tabular"
          >
            {d > 0 ? "+" : "−"}
            {Math.abs(d)}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}
