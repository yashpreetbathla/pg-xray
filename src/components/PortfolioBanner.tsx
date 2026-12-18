import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { useState } from "react";
import { EASE } from "@/lib/motion";

const KEY = "pg-xray:portfolio-banner-dismissed";
const URL = "https://yashpreetbathla.github.io/notion-flow-portfolio/";

const dismissedBefore = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** Thin strip above the top bar; once closed it stays closed (localStorage). */
export function PortfolioBanner() {
  const [open, setOpen] = useState(() => !dismissedBefore());
  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* private mode: just hide for this visit */
    }
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="banner"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="relative shrink-0 overflow-hidden border-b border-rule bg-well"
          role="region"
          aria-label="About the author"
        >
          <div className="flex h-9 items-center justify-center gap-3 px-10 font-mono text-[11.5px] text-dim">
            <span className="pulse-square block h-1.5 w-1.5 shrink-0 bg-lemon" aria-hidden />
            <span className="truncate">
              Built by <span className="text-bone">Yashpreet Bathla</span>
              <span className="hidden sm:inline"> · senior software engineer, Postgres at ClickHouse</span>
            </span>
            <a
              href={URL}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex shrink-0 items-center gap-1 text-lemon underline decoration-lemon/30 underline-offset-4 transition-colors hover:decoration-lemon"
            >
              see my work
              <ArrowUpRight size={13} className="transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px" aria-hidden />
            </a>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss banner"
            className="absolute right-3 top-0 grid h-9 w-8 place-items-center text-faint transition-colors hover:text-bone"
          >
            <X size={14} aria-hidden />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
