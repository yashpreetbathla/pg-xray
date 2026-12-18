import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useSimple } from "@/lib/view";
import type { Insight, InsightTone } from "@/lib/narrate";
import { EASE } from "@/lib/motion";
import { T, useStage } from "@/lib/stage";
import { Glossed } from "./Term";
import { Section } from "./Section";

const chipTone: Record<InsightTone, string> = {
  heap: "border-rule-strong text-bone",
  index: "border-rule-strong text-dim",
  xact: "border-lemon/40 text-lemon/80",
  bg: "border-rule text-faint italic",
  diff: "border-rule text-dim",
  error: "border-lemon/70 text-lemon",
  fpi: "border-lemon/60 text-lemon",
};

export function Narrator({ insights, sql }: { insights: Insight[] | null; sql?: string }) {
  const { seq, instant } = useStage();
  const simple = useSimple();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [seq]);
  const LIMIT = 3;
  const shown = insights && simple && !more ? insights.slice(0, LIMIT) : insights;
  const hidden = insights ? insights.length - (shown?.length ?? 0) : 0;
  return (
    <Section title="What just happened" tech="narrator" collapsible={false} meta={sql ? <span className="block max-w-[260px] truncate">{sql}</span> : null}>
      <div aria-live="polite" aria-atomic="false">
        {!insights ? (
          <p className="border border-dashed border-rule px-4 py-5 text-[13px] text-faint">
            Run a statement — the WAL it writes and the page diff get translated into plain English here.
          </p>
        ) : (
          <ol className="hairline grid-cols-1" key={`${seq}-${instant ? 1 : 0}`}>
            {shown!.map((ins, i) => (
              <motion.li
                key={ins.id}
                initial={instant ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: instant ? 0 : 0.64, ease: EASE, delay: instant ? 0 : T.narr + i * 0.075 }}
                className="flex items-start gap-3 px-3.5 py-2.5"
              >
                <span className="w-5 shrink-0 pt-[2px] font-mono text-[10px] text-faint tabular">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1 text-[13px] leading-[20px] text-dim">
                  <span className={`mr-2 inline-block border px-1.5 align-[1px] font-mono text-[10.5px] leading-[16px] ${chipTone[ins.tone]}`}>
                    {ins.chip}
                  </span>
                  <Glossed text={ins.text} />
                </span>
              </motion.li>
            ))}
          </ol>
        )}
        {hidden > 0 ? (
          <button type="button" onClick={() => setMore(true)} className="mt-2 font-mono text-[11px] text-faint underline decoration-rule-strong underline-offset-4 hover:text-bone">
            show {hidden} more
          </button>
        ) : null}
      </div>
    </Section>
  );
}
