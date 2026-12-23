import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";
import { EASE } from "@/lib/motion";
import type { Note, Place, Scene, Slot } from "./types";

const MOVE = { duration: 0.8, ease: EASE };

/** One place data can be. Only the place in focus is fully lit. */
function Box({ place, focus, name, className = "", children }: {
  place: Place;
  focus: Place;
  name: string;
  className?: string;
  children?: ReactNode;
}) {
  const on = place === focus;
  return (
    <motion.section
      aria-label={name}
      aria-current={on ? "step" : undefined}
      animate={{ opacity: on ? 1 : 0.5 }}
      transition={{ duration: 0.45, ease: EASE }}
      className={`relative min-w-0 border bg-ground p-3 transition-colors duration-500 sm:p-4 ${on ? "border-bone" : "border-rule-strong"} ${className}`}
    >
      <h3 className="!tracking-normal text-[13px] leading-5">{name}</h3>
      {children}
    </motion.section>
  );
}

const CARD = "grid h-9 min-w-[52px] place-items-center px-2.5 text-[14px] sm:h-10 sm:text-[15px]";
const MAX_ROWS = 10;

/** Rows by name. `from`: which way new ones arrive, so you can see where they came from. */
function Rows({ slots, from }: { slots: Slot[]; from: "above" | "below" }) {
  // Signposts and removed stubs are a few leftover bytes, not rows: only the evidence mentions them.
  const all = slots.map((s, i) => ({ ...s, n: i + 1 })).filter((s) => s.state !== "redirect" && s.state !== "stub");
  const hidden = Math.max(0, all.length - MAX_ROWS);
  const dy = from === "below" ? 60 : -60;
  return (
    <ul className="mt-2 flex min-h-[36px] flex-wrap items-center gap-1.5 sm:min-h-[40px]">
      {hidden ? <li className="px-1 text-[13px] text-dim">{hidden} more</li> : null}
      <AnimatePresence mode="popLayout" initial={false}>
        {all.slice(hidden).map((s, i) => {
          const name = s.name ?? `row ${s.n}`;
          const motionProps = {
            initial: { opacity: 0, y: dy },
            animate: { opacity: 1, y: 0 },
            exit: { opacity: 0, scale: 0.8 },
            transition: { ...MOVE, delay: i * 0.05 },
          };
          if (s.state === "unused")
            return <motion.li key={`${s.n}-free`} {...motionProps} className={`${CARD} border border-dashed border-rule-strong text-faint`}>free</motion.li>;
          if (s.state === "dead")
            return <motion.li key={s.n} {...motionProps} aria-label={`${name}, crossed out`} className={`${CARD} border border-rule-strong text-dim line-through decoration-bone decoration-2`}>{name}</motion.li>;
          return (
            <motion.li key={s.n} {...motionProps} className={`${CARD} transition-colors duration-500 ${s.fresh ? "bg-lemon text-ground" : "bg-tuple text-tuple-ink"}`}>{name}</motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

const MAX_NOTES = 4;

function Notes({ notes }: { notes: Note[] }) {
  const hidden = Math.max(0, notes.length - MAX_NOTES);
  return (
    <ul className="mt-2 min-h-[48px] space-y-0.5 font-mono text-[13px] leading-6 text-bone">
      {hidden ? <li className="text-dim">{hidden} more</li> : null}
      {notes.slice(hidden).map((n, i) => (
        <motion.li key={n.id} initial={{ opacity: 0, y: -60 }} animate={{ opacity: 1, y: 0 }} transition={{ ...MOVE, delay: 0.1 + i * 0.25 }} className="truncate">
          {n.label === "done" ? "✓ done" : n.label}
        </motion.li>
      ))}
    </ul>
  );
}

function Band({ name, hint, children }: { name: string; hint: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-[14px] text-dim"><span className="text-bone">{name}</span> · {hint}</p>
      {children}
    </div>
  );
}

export type Power = "on" | "off" | "back";

export function Stage({ scene, focus, sql, reply, power }: { scene: Scene; focus: Place; sql: string; reply: string | null; power: Power }) {
  const off = power === "off";
  return (
    <div className="mx-auto w-full max-w-[680px] space-y-4 lg:space-y-6">
      <Box place="you" focus={focus} name="You">
        <p className="mt-1.5 min-h-[20px] break-words font-mono text-[13px] leading-5 text-dim">
          <span className="line-clamp-2">{sql}</span>
        </p>
        <p className="min-h-[20px] font-mono text-[13px] leading-5 text-bone">
          {reply !== null && power === "on" ? (
            <motion.span initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={MOVE} className="inline-block">{reply}</motion.span>
          ) : null}
        </p>
      </Box>

      {scene.index ? (
        <Box place="index" focus={focus} name="Index">
          <p className="mt-1.5 min-h-[20px] text-[14px] leading-5 text-bone">{scene.index.answer ? `It's here: ${scene.index.answer}` : ""}</p>
        </Box>
      ) : null}

      <Band name="Memory" hint="fast, but wiped when the power goes out">
        <Box place="memory" focus={focus} name="Copy of your table" className={off ? "border-dashed" : ""}>
          {off || !scene.memory ? (
            <p className="mt-2 grid min-h-[36px] items-center text-[14px] text-dim sm:min-h-[40px]">{off ? "Wiped" : "Nothing here yet"}</p>
          ) : (
            <Rows slots={scene.memory} from="below" />
          )}
        </Box>
      </Band>

      <Band name="Disk" hint="slow, but it stays">
        <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,3fr)] gap-3">
          <Box place="file" focus={focus} name="Table file">
            <Rows slots={scene.file} from="above" />
          </Box>
          <Box place="notes" focus={focus} name="Notes">
            <Notes notes={scene.notes} />
          </Box>
        </div>
      </Band>
    </div>
  );
}
