import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";

export type Mode = "tour" | "free";

export function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const opts: { id: Mode; label: string }[] = [
    { id: "tour", label: "Tour" },
    { id: "free", label: "Free play" },
  ];
  return (
    <div role="tablist" aria-label="Mode" className="relative inline-grid grid-cols-2 border border-rule-strong">
      {opts.map((o) => {
        const on = mode === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.id)}
            className={`relative h-8 px-4 text-[13px] transition-colors duration-200 ${on ? "text-ground" : "text-dim hover:text-bone"}`}
          >
            {on ? (
              <motion.span layoutId="mode-pill" className="absolute inset-0 bg-lemon" transition={{ duration: 0.4, ease: EASE }} />
            ) : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
