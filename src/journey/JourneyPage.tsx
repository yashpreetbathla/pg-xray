import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PortfolioBanner } from "@/components/PortfolioBanner";
import { EASE } from "@/lib/motion";
import { useTheme } from "@/lib/theme";
import { LIVE, live } from "./live";
import recordings from "./recordings.json";
import { Reported } from "./Reported";
import { Stage, type Power } from "./Stage";
import { tell } from "./story";
import type { Journey, Place, Scene, Trace } from "./types";

const JOURNEYS = recordings as unknown as Journey[];
const OWN = "sql";
const TABS = [...JOURNEYS.map((j) => j.id), ...(LIVE ? [OWN] : [])];
const LABEL: Record<string, string> = { insert: "Add", select: "Find", update: "Change", delete: "Delete", vacuum: "Clean up", [OWN]: "Your SQL" };
const label = (id: string) => LABEL[id] ?? id;

const fromHash = () => {
  const id = window.location.hash.slice(1);
  return TABS.includes(id) ? id : TABS[0];
};

function firstLine(reply: string) {
  const lines = reply.split("\n").map((l) => l.trim());
  // psql draws a table; the first row of data is the part worth showing
  const rule = lines.findIndex((l) => /^-[-+]*$/.test(l));
  return (rule >= 0 && lines[rule + 1]) || lines[0] || "";
}

const row = (name: string, fresh = false) => ({ state: "live" as const, name, fresh });

/** The picture after the plug is pulled at `scene`, built from what a real crash left behind. */
function crashView(journey: Journey, scene: Scene, power: Power): { title: string; body: string; focus: Place; scene: Scene } {
  if (power === "off")
    return { title: "The power goes out.", body: "Everything in memory is gone. Only the disk is left.", focus: "memory", scene };
  const crash = scene.safe ? journey.crashes!.after : journey.crashes!.before;
  const known = new Set(scene.file.map((x) => x.name));
  const rows = crash.rows.map((name) => row(name, !known.has(name) || name === "linus"));
  const back = { ...scene, memory: rows };
  // Before it opens again, Postgres also brings the table file up to date.
  if (scene.safe)
    return { title: "linus is back.", body: "When it started again, Postgres read the note on disk and added linus again. That's why it writes the note before telling you it's saved.", focus: "memory", scene: { ...back, file: rows } };
  return { title: "linus is gone.", body: "There was no finished note on disk, so there was nothing to bring linus back from. But Postgres hadn't told you it was saved yet. It never broke a promise.", focus: "memory", scene: { ...back, notes: [] } };
}

export function JourneyPage() {
  const [tab, setTab] = useState(fromHash);
  const [at, setAt] = useState(0);
  const [own, setOwn] = useState<Trace | null>(null);
  const [power, setPower] = useState<Power>("on");
  const [guess, setGuess] = useState<"yes" | "no" | null>(null);
  const { theme, toggle } = useTheme();

  const traces = useMemo(() => (tab === OWN ? (own ? [own] : []) : JOURNEYS.find((j) => j.id === tab)!.traces), [tab, own]);
  const stops = useMemo(() => tell(traces), [traces]);
  const stop = stops[Math.min(at, stops.length - 1)];
  const last = at >= stops.length - 1;
  const journey = JOURNEYS.find((j) => j.id === tab);
  const nextTab = tab === OWN ? undefined : JOURNEYS[JOURNEYS.findIndex((j) => j.id === tab) + 1]?.id;

  // The one thing worth getting wrong first: "saved" doesn't mean "in the table file".
  const asking = tab === "insert" && stop?.id === "0-reply" && guess === null && power === "on";
  const canCrash = !!journey?.crashes && !!stop && ["0-change", "0-save", "0-reply"].includes(stop.id) && !asking;
  const crash = journey?.crashes && stop && power !== "on" ? crashView(journey, stop.scene, power) : null;
  const shown = crash ?? stop;

  const go = useCallback((n: number) => {
    setPower("on");
    setAt(n);
  }, []);
  const open = useCallback((id: string) => {
    setTab(id);
    go(0);
    setGuess(null);
    if (window.location.hash !== `#${id}`) window.history.replaceState(null, "", `#${id}`);
  }, [go]);
  const next = useCallback(() => {
    if (power !== "on" || asking) return;
    if (!last) go(at + 1);
    else if (nextTab) open(nextTab);
  }, [at, last, nextTab, open, go, power, asking]);
  const back = useCallback(() => go(power === "on" ? Math.max(0, at - 1) : at), [go, at, power]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back]);

  // Postgres answers at the last step of the statement itself; what follows happens later.
  const replied = at >= stops.findLastIndex((s) => s.id.startsWith("0-"));

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-full flex-col bg-ground text-dim">
        <PortfolioBanner />
        <header className="flex h-14 shrink-0 items-center gap-4 border-b border-rule px-4 sm:px-6">
          <span aria-hidden className="grid h-[18px] w-[18px] place-items-center bg-lemon font-mono text-[12px] font-bold leading-none text-ground">X</span>
          <h1 className="flex-1 truncate text-[16px]">pg x-ray</h1>
          <a href="#learn" className="text-[13px] text-dim underline decoration-rule-strong underline-offset-4 transition-colors hover:text-bone">Learn from zero</a>
          <a href="#lab" className="text-[13px] text-dim underline decoration-rule-strong underline-offset-4 transition-colors hover:text-bone">Open the lab</a>
          <button type="button" className="btn-secondary" onClick={toggle} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>
            {theme === "light" ? <Moon size={13} strokeWidth={1.5} /> : <Sun size={13} strokeWidth={1.5} />}
          </button>
        </header>

        <nav aria-label="Journeys" className="flex shrink-0 gap-1 overflow-x-auto px-2 pt-3 sm:px-4">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              aria-current={id === tab ? "page" : undefined}
              onClick={() => open(id)}
              className={`relative h-9 shrink-0 px-2.5 text-[13px] transition-colors ${id === tab ? "text-bone" : "text-faint hover:text-bone"}`}
            >
              {label(id)}
              {id === tab ? <motion.span layoutId="tab" transition={{ duration: 0.4, ease: EASE }} className="absolute inset-x-2.5 bottom-0 h-px bg-lemon" /> : null}
            </button>
          ))}
        </nav>

        <main className="flex flex-1 flex-col px-4 pt-5 sm:px-6 lg:grid lg:grid-cols-[minmax(300px,4fr)_7fr] lg:content-start lg:items-start lg:gap-14 lg:pb-8 lg:pt-[clamp(24px,8vh,96px)]">
          {/* On a phone the picture slots in between the words and the controls, which stay in reach. */}
          <div className="contents min-w-0 lg:block">
            {tab === OWN ? <OwnSql onTrace={(t) => { setOwn(t); go(0); }} /> : null}

            {stop ? (
              <>
                <div aria-live="polite" className="min-h-[164px] lg:min-h-[230px]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${tab}-${stop.id}-${power}-${asking}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3, ease: EASE }}
                    >
                      <h2 className="text-balance text-[26px] leading-[1.08] sm:text-[38px]">{asking ? "Postgres says it's saved." : shown.title}</h2>
                      <p className="mt-3 max-w-[46ch] text-[15px] leading-[1.5] sm:text-[16px] lg:mt-4 lg:leading-[1.55]">{asking ? "Is linus in the table file yet?" : `${guess && power === "on" && tab === "insert" && stop.id === "0-reply" ? (guess === "no" ? "Right, not yet. " : "Not yet! ") : ""}${shown.body}`}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="sticky bottom-0 z-20 order-3 -mx-4 mt-4 border-t border-rule bg-ground px-4 pb-1 pt-3 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:p-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  {asking ? (
                    <>
                      <button type="button" onClick={() => setGuess("yes")} className="h-10 bg-lemon px-5 text-[14px] font-medium text-ground transition-opacity hover:opacity-85">Yes, it is</button>
                      <button type="button" onClick={() => setGuess("no")} className="h-10 bg-lemon px-5 text-[14px] font-medium text-ground transition-opacity hover:opacity-85">Not yet</button>
                    </>
                  ) : power === "off" ? (
                    <button type="button" onClick={() => setPower("back")} className="h-10 bg-lemon px-5 text-[14px] font-medium text-ground transition-opacity hover:opacity-85">Turn it back on</button>
                  ) : power === "back" ? (
                    <button type="button" onClick={() => setPower("on")} className="h-10 bg-lemon px-5 text-[14px] font-medium text-ground transition-opacity hover:opacity-85">Carry on as if it never happened</button>
                  ) : (
                    <>
                      <button type="button" className="btn-secondary !h-10 !px-4" onClick={back} disabled={at === 0}>Back</button>
                      {!last || nextTab ? (
                        <button type="button" onClick={next} className="h-10 bg-lemon px-5 text-[14px] font-medium text-ground transition-opacity hover:opacity-85">{last ? `Next: ${label(nextTab!)}` : "Next"}</button>
                      ) : tab !== OWN ? (
                        <a href="#lab" className="inline-flex items-center h-10 bg-lemon px-5 text-[14px] font-medium text-ground transition-opacity hover:opacity-85">Try your own SQL in the lab</a>
                      ) : null}
                      {canCrash ? <button type="button" className="btn-secondary !h-10 !px-4" onClick={() => setPower("off")}>Pull the plug</button> : null}
                    </>
                  )}
                </div>

                <ol aria-label="Stops" className="mt-1 flex gap-1 lg:mt-6 lg:max-w-[420px]">
                  {stops.map((s, i) => (
                    <li key={s.id} className="flex-1">
                      <button type="button" onClick={() => go(i)} aria-label={`Stop ${i + 1}: ${s.title}`} aria-current={i === at ? "step" : undefined} className="group block w-full py-2">
                        <span className={`block h-[3px] transition-colors duration-300 ${i <= at ? "bg-bone" : "bg-rule-strong group-hover:bg-faint"}`} />
                      </button>
                    </li>
                  ))}
                </ol>
                </div>

                <div className="order-2 mt-6">
                  {crash ? null : <Reported key={`${tab}-${stop.id}`} signals={stop.signals} main={stop.key} />}
                </div>
              </>
            ) : null}
          </div>

          {stop ? (
              <div className="order-1 min-w-0 lg:order-none">
              <Stage key={`${tab}-${own?.signals.length ?? 0}-${own?.sql ?? ""}`} scene={shown.scene} focus={shown.focus} power={power} sql={traces[0].sql} reply={replied ? firstLine(traces[0].reply) : null} />
              </div>
          ) : null}
        </main>
      </div>
    </MotionConfig>
  );
}

function OwnSql({ onTrace }: { onTrace: (t: Trace) => void }) {
  const [sql, setSql] = useState("INSERT INTO users VALUES (5, 'barbara');");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = async (job: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="mb-8"
      onSubmit={(e) => {
        e.preventDefault();
        void act(async () => onTrace(await live.run(sql)));
      }}
    >
      <label htmlFor="own-sql" className="mb-2 block text-[13px]">Any statement. The table is users (id, name).</label>
      <textarea
        id="own-sql"
        rows={2}
        spellCheck={false}
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        className="block w-full resize-y border border-rule-strong bg-well px-3 py-2 font-mono text-[13px] leading-5 text-bone"
      />
      <div className="mt-2 flex gap-2">
        <button type="submit" disabled={busy || !sql.trim()} className="h-8 bg-bone px-4 text-[13px] text-ground disabled:opacity-50">{busy ? "Running…" : "Run"}</button>
        <button type="button" disabled={busy} className="btn-secondary" onClick={() => act(async () => void (await live.reset()))}>Reset the table</button>
      </div>
      {error ? <p role="alert" className="mt-3 text-[13px] text-bone">{error}</p> : null}
    </form>
  );
}
