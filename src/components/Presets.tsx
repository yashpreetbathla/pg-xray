import type { Preset } from "@shared/types";
import { motion, useReducedMotion } from "framer-motion";
import { EASE } from "@/lib/motion";

type Props = {
  presets: Preset[];
  activeId: string | null;
  disabled: boolean;
  onPick: (p: Preset) => void;
};

export function Presets({ presets, activeId, disabled, onPick }: Props) {
  const reduce = useReducedMotion();
  if (!presets.length) return null;
  return (
    <section aria-labelledby="presets-h">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="presets-h" className="flex items-baseline gap-2 text-[18px] leading-none">
          Try an experiment <span className="font-mono text-[11px] tracking-normal text-faint">· presets</span>
        </h2>
        <span className="font-mono text-[11px] text-faint">click to load + run</span>
      </div>
      <div className="hairline grid-cols-2">
        {presets.map((p, i) => {
          const active = p.id === activeId;
          return (
            <motion.button
              key={p.id}
              type="button"
              disabled={disabled}
              onClick={() => onPick(p)}
              title={p.sql}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduce ? 0 : 0.64, ease: EASE, delay: reduce ? 0 : i * 0.06 }}
              className={`group relative flex min-h-[64px] flex-col items-start gap-1 px-3.5 py-3 text-left transition-colors duration-200 ease-out hover:!bg-panel disabled:cursor-not-allowed disabled:opacity-50 ${active ? "!bg-well" : ""}`}
            >
              <span
                aria-hidden
                className={`absolute inset-y-0 left-0 w-[2px] bg-lemon transition-opacity duration-300 ease-out ${active ? "opacity-100" : "opacity-0"}`}
              />
              <span className="text-[13.5px] font-medium leading-tight text-bone">{p.label}</span>
              <span className="text-[12px] leading-snug text-faint">{p.teaches}</span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
