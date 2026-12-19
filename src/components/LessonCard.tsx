import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import type { Lesson } from "@/lib/lessons";
import { EASE } from "@/lib/motion";
import { Terminal } from "./Terminal";
import { Glossed } from "./Term";

type Props = {
  lessons: Lesson[];
  index: number;
  dir: 1 | -1;
  sql: string | null;
  ran: boolean;
  running: boolean;
  disabled: boolean;
  error?: string | null;
  completed: Set<number>;
  onRun: () => void;
  onNext: () => void;
  onBack: () => void;
  onStartOver: () => void;
  onFreePlay: () => void;
  /** Simple view: no reading guide or checklist; the guided focus shows what to look at */
  simple?: boolean;
  /** guided focus is running: hold the takeaway until it ends */
  focusing?: boolean;
};

/** types a sentence out; reserves the full layout so nothing jumps */
function TypeOut({ text, run }: { text: string; run: boolean }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(run && !reduce ? 0 : text.length);
  useEffect(() => {
    if (!run || reduce) return setN(text.length);
    setN(0);
    const start = performance.now() + 500;
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.max(0, Math.floor((now - start) / 16));
      setN(Math.min(text.length, k));
      if (k < text.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, run, reduce]);
  if (n >= text.length) return <Glossed text={text} />;
  return (
    <span aria-label={text}>
      <span aria-hidden>{text.slice(0, n)}</span>
      <span aria-hidden className="inline-block h-[13px] w-[6px] translate-y-[2px] bg-lemon" />
      <span aria-hidden className="text-transparent">{text.slice(n)}</span>
    </span>
  );
}

function Progress({ total, index, completed }: { total: number; index: number; completed: Set<number> }) {
  const reduce = useReducedMotion();
  return (
    <div className="flex gap-1" aria-label={`Lesson ${index + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const done = completed.has(i);
        const cur = i === index;
        return (
          <span key={i} className={`relative block h-2.5 w-2.5 overflow-hidden border ${cur ? "border-bone" : done ? "border-lemon" : "border-rule-strong"}`}>
            <motion.span
              className="absolute inset-0 origin-left bg-lemon"
              initial={false}
              animate={{ scaleX: done ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 0.5, ease: EASE, delay: reduce ? 0 : 0.2 }}
            />
          </span>
        );
      })}
    </div>
  );
}

export function LessonCard(p: Props) {
  const reduce = useReducedMotion();
  const lesson = p.lessons[p.index];
  const last = p.index === p.lessons.length - 1;
  const variants = {
    enter: (d: number) => (reduce ? { opacity: 1, x: 0 } : { opacity: 0, x: 48 * d }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: -48 * d }),
  };

  return (
    <Terminal
      path={p.simple ? "" : `~/xray/tour/${String(p.index + 1).padStart(2, "0")}-${lesson.id}`}
      right={
        <button type="button" onClick={p.onStartOver} className="font-mono text-[11px] text-faint underline-offset-2 hover:text-bone hover:underline">
          start over
        </button>
      }
      bodyClassName="overflow-hidden"
    >
      {p.running ? (
        <div className="absolute inset-x-0 top-8 h-px overflow-hidden" aria-hidden>
          <div className="sweep h-px w-1/4 bg-lemon" />
        </div>
      ) : null}
      <AnimatePresence mode="wait" custom={p.dir} initial={false}>
        <motion.div
          key={lesson.id}
          custom={p.dir}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: reduce ? 0 : 0.42, ease: EASE }}
          className="p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <span className="font-mono text-[11px] text-faint">
              Lesson {p.index + 1} of {p.lessons.length}
            </span>
            <Progress total={p.lessons.length} index={p.index} completed={p.completed} />
          </div>

          <h3 className="mb-2 text-[24px] leading-[1.1]">{lesson.title}</h3>
          <p className="mb-4 text-[13.5px] leading-[21px] text-dim">
            <Glossed text={lesson.why} />
          </p>

          {p.index === 0 && !p.simple ? (
            <div className="mb-4 border border-rule bg-well/60 px-3.5 py-3 text-[12.5px] leading-[19px] text-dim">
              <div className="eyebrow mb-1.5">how to read this screen</div>
              <div>
                <span className="text-bone">Right</span> — the actual 8 KB heap page: header, line pointers, free space and tuples, then one card per row version.
              </div>
              <div>
                <span className="text-bone">Below</span> — the WAL records your statement wrote, and a plain-English narration.
              </div>
              <div>
                <span className="text-lemon">Lemon</span> marks whatever just changed. Hover anything with a dotted underline for a definition.
              </div>
            </div>
          ) : null}

          <pre className="mb-4 overflow-x-auto whitespace-pre-wrap break-words border border-rule bg-well px-3.5 py-3 font-mono text-[12.5px] leading-[19px] text-bone">
            <span className="select-none text-lemon/70">$ </span>
            {p.sql ?? "— preset not available from the API —"}
          </pre>

          {p.simple ? null : (
          <div className="mb-4">
            <div className="eyebrow mb-2">look for</div>
            <ul className="space-y-1.5">
              {lesson.lookFor.map((b, i) => (
                <li key={b} className="flex gap-2.5 text-[13px] leading-[19px] text-dim">
                  <span className="mt-[3px] grid h-3 w-3 shrink-0 place-items-center border border-rule-strong">
                    <AnimatePresence>
                      {p.ran ? (
                        <motion.span
                          initial={reduce ? false : { scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: reduce ? 0 : 0.35, ease: EASE, delay: reduce ? 0 : 0.9 + i * 0.35 }}
                          className="grid h-3 w-3 place-items-center bg-lemon text-ground"
                        >
                          <Check size={9} strokeWidth={3} />
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </span>
                  <span>
                    <Glossed text={b} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          )}

          {p.error ? (
            <div role="alert" className="mb-4 flex gap-3 border border-rule-strong bg-well px-3 py-2.5 font-mono text-[12px] leading-[18px]">
              <span className="shrink-0 text-faint">postgres said</span>
              <span className="text-bone/90">{p.error}</span>
            </div>
          ) : null}

          <AnimatePresence>
            {p.ran && !p.focusing ? (
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduce ? 0 : 0.64, ease: EASE, delay: reduce ? 0 : 0.35 }}
                className="relative mb-4 bg-well py-3 pl-4 pr-3.5 text-[13.5px] leading-[21px] text-bone"
              >
                <span aria-hidden className="absolute inset-y-0 left-0 w-[2px] bg-lemon" />
                <div className="eyebrow mb-1 text-lemon/80">takeaway</div>
                <TypeOut text={lesson.takeaway} run />
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="flex items-center gap-2">
            <button type="button" onClick={p.onBack} disabled={p.index === 0} className="btn-secondary h-10 whitespace-nowrap" aria-label="Previous lesson">
              ←<span className="hidden sm:inline"> Back</span>
            </button>
            <div className="flex-1" />
            <button
              id={p.ran ? undefined : "run-button"}
              type="button"
              onClick={p.onRun}
              disabled={p.disabled || p.running || !p.sql}
              className={
                p.ran
                  ? "btn-secondary h-10 whitespace-nowrap"
                  : "inline-flex h-10 items-center gap-2 whitespace-nowrap bg-lemon px-4 sm:px-5 text-[14px] font-medium text-ground transition-opacity duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              }
            >
              {p.running ? "Running…" : p.ran ? <>Run<span className="hidden sm:inline"> again</span></> : <>Run<span className="hidden sm:inline"> this step</span></>}
            </button>
            <button
              id={p.ran ? "run-button" : undefined}
              type="button"
              onClick={last ? p.onFreePlay : p.onNext}
              className={
                p.ran
                  ? "inline-flex h-10 items-center gap-2 whitespace-nowrap bg-lemon px-4 text-[14px] font-medium text-ground transition-opacity duration-200 hover:opacity-90 sm:px-5"
                  : "btn-secondary h-10 whitespace-nowrap"
              }
            >
              {last ? "Free play →" : <>Next<span className="hidden sm:inline"> lesson</span> →</>}
            </button>
          </div>
          {p.simple ? null : <p className="mt-3 font-mono text-[10.5px] text-faint">← / → to move between lessons</p>}
        </motion.div>
      </AnimatePresence>
    </Terminal>
  );
}
