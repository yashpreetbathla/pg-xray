import { useState, type ReactNode } from "react";
import { useSimple } from "@/lib/view";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { EASE } from "@/lib/motion";

type Props = {
  title: ReactNode;
  tech?: ReactNode;
  meta?: ReactNode;
  open?: boolean;
  onToggle?: (open: boolean) => void;
  defaultOpen?: boolean;
  collapsible?: boolean;
  spot?: boolean;
  children: ReactNode;
  id?: string;
};

/** Plain-English heading + faint mono technical name; optional chevron collapse; spotlight pulse. */
export function Section({ title, tech, meta, open: openProp, onToggle, defaultOpen = true, collapsible = true, spot, children, id }: Props) {
  const reduce = useReducedMotion();
  const simple = useSimple();
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const toggle = () => {
    onToggle?.(!open);
    if (openProp === undefined) setInner(!open);
  };
  const head = (
    <>
      {collapsible ? (
        <ChevronRight
          size={14}
          strokeWidth={1.5}
          className={`shrink-0 self-center text-faint transition-transform duration-300 ease-out ${open ? "rotate-90" : ""}`}
          aria-hidden
        />
      ) : null}
      <h2 className="text-[18px] leading-none">{title}</h2>
      {tech && !simple ? <span className="font-mono text-[11px] text-faint">· {tech}</span> : null}
    </>
  );
  return (
    <section id={id} className={`relative ${spot ? "spotlight" : ""}`}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        {collapsible ? (
          <button type="button" onClick={toggle} aria-expanded={open} className="flex items-baseline gap-2 text-left">
            {head}
          </button>
        ) : (
          <div className="flex items-baseline gap-2">{head}</div>
        )}
        {meta && !simple ? <div className="font-mono text-[11px] text-faint">{meta}</div> : null}
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="body"
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
