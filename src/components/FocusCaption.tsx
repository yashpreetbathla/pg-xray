import { AnimatePresence, motion } from "framer-motion";
import type { Beat } from "@/lib/lessons";
import { EASE } from "@/lib/motion";
import { Glossed } from "./Term";

/** Subtitle bar for the guided focus: one caption, a progress line, next / skip. */
export function FocusCaption({
  beat,
  index,
  total,
  ms,
  paused,
  onPause,
  onNext,
  onSkip,
}: {
  beat: Beat | null;
  index: number;
  total: number;
  ms: number;
  paused: boolean;
  onPause: (p: boolean) => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  const last = index === total - 1;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-4 pb-4 sm:pb-6">
    <AnimatePresence>
      {beat ? (
        <motion.div
          key="focus-caption"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.45, ease: EASE }}
          onMouseEnter={() => onPause(true)}
          onMouseLeave={() => onPause(false)}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto relative w-full max-w-[620px] border border-lemon/40 bg-panel shadow-[0_20px_60px_rgb(var(--ground)/0.7)]"
          role="status"
          aria-live="polite"
        >
          <div className="relative overflow-hidden px-4 pb-3 pt-3.5 sm:px-5 sm:pt-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="text-[15px] leading-[22px] text-bone sm:text-[16px] sm:leading-[24px]"
              >
                <Glossed text={beat.caption} />
              </motion.p>
            </AnimatePresence>
            <div className="mt-3 flex items-center gap-3 font-mono text-[11px] text-faint">
              <span className="flex gap-1" aria-label={`step ${index + 1} of ${total}`}>
                {Array.from({ length: total }, (_, i) => (
                  <span key={i} className={`block h-1.5 w-1.5 ${i <= index ? "bg-lemon" : "border border-rule-strong"}`} />
                ))}
              </span>
              <span className="flex-1" />
              <button type="button" onClick={onSkip} className="hover:text-bone">
                skip · esc
              </button>
              <button type="button" onClick={onNext} className="border border-rule-strong px-2.5 py-1 text-bone hover:border-lemon hover:text-lemon">
                {last ? "done" : "next →"}
              </button>
            </div>
          </div>
          {/* time left on this step */}
          <motion.span
            key={`bar-${index}-${paused ? "p" : "r"}`}
            aria-hidden
            className="absolute bottom-0 left-0 block h-[2px] bg-lemon/70"
            initial={{ width: "0%" }}
            animate={{ width: paused ? "0%" : "100%" }}
            transition={{ duration: paused ? 0 : ms / 1000, ease: "linear" }}
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
    </div>
  );
}
