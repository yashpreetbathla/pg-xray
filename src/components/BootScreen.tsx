import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { Terminal } from "./Terminal";

const STEPS = [
  "loading postgres (webassembly)",
  "opening data directory in indexeddb",
  "loading pageinspect · pg_walinspect · pg_visibility",
  "seeding table users (first visit only)",
];

/** Calm boot sequence while PGlite starts (~1–3 s). */
export function BootScreen() {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? STEPS.length : 1);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setShown((n) => Math.min(n + 1, STEPS.length)), 650);
    return () => window.clearInterval(t);
  }, [reduce]);

  return (
    <div className="grid h-full place-items-center p-8">
      <div className="w-full max-w-[520px]">
        <h1 className="mb-2 text-[32px] leading-none">Booting Postgres in your browser.</h1>
        <p className="mb-6 text-[14px] text-dim">A real Postgres, compiled to WebAssembly. Nothing to install.</p>
        <Terminal path="~/pg-xray">
          <div className="space-y-1 bg-well px-4 py-4 font-mono text-[13px] leading-[22px]">
            {STEPS.slice(0, shown).map((s, i) => (
              <motion.div
                key={s}
                initial={reduce ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                className="flex gap-2"
              >
                <span className={i < shown - 1 ? "text-lemon/70" : "text-faint"}>{i < shown - 1 ? "✓" : "$"}</span>
                <span className={i < shown - 1 ? "text-dim" : "text-bone"}>{s}</span>
                {i === shown - 1 && (
                  <span className="caret ml-1 inline-block h-3 w-1.5 translate-y-[5px] bg-faint" aria-hidden />
                )}
              </motion.div>
            ))}
          </div>
        </Terminal>
      </div>
    </div>
  );
}
