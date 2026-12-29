import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, useReducedMotion } from "framer-motion";
import type { Preset, RunResult, Snapshot } from "@shared/types";
import { api, LOST_EVENT } from "./api";
import { diffSnapshots, itemKey } from "./lib/diff";
import { HoverProvider } from "./lib/hover";
import { LESSONS, lessonForPreset, type RegionId } from "./lib/lessons";
import { narrate } from "./lib/narrate";
import { STAGE_DEFAULT, StageProvider, T, type Stage } from "./lib/stage";
import { TopBar } from "./components/TopBar";
import { Console } from "./components/Console";
import { Presets } from "./components/Presets";
import { Narrator } from "./components/Narrator";
import { WalStream } from "./components/WalStream";
import { ResultTable } from "./components/ResultTable";
import { StatsStrip } from "./components/StatsStrip";
import { HeapPageView } from "./components/HeapPageView";
import { IndexStrip } from "./components/IndexStrip";
import { EmptyState } from "./components/EmptyState";
import { BootScreen } from "./components/BootScreen";
import { PortfolioBanner } from "./components/PortfolioBanner";
import { Dim } from "./components/Dim";
import { FocusCaption } from "./components/FocusCaption";
import type { Beat } from "./lib/lessons";
import { useSimple } from "./lib/view";
import { Section } from "./components/Section";
import { LessonCard } from "./components/LessonCard";
import { ModeToggle, type Mode } from "./components/ModeToggle";
import { Flights } from "./components/Flights";
import { HoverLink } from "./components/HoverLink";
import { Term } from "./components/Term";

const LS_MODE = "pgxray.mode";
const LS_LESSON = "pgxray.lesson";

const readLS = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const writeLS = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
};

/** `#lab/vacuum` opens the lab on that lesson (the films link here). */
const linkedLesson = () => LESSONS.findIndex((l) => `#lab/${l.presetId}` === window.location.hash);

const VACUUM_RE = /^Heap2\/(VACUUM|PRUNE_VACUUM)/;

export default function App() {
  const reduce = !!useReducedMotion();

  // ---- data ----
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [base, setBase] = useState<Snapshot | null>(null); // previous snapshot for diffing
  const [lastRun, setLastRun] = useState<RunResult | null>(null);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [online, setOnline] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  // ---- ui ----
  const simple = useSimple();
  const [mode, setModeState] = useState<Mode>(() => (linkedLesson() < 0 && readLS(LS_MODE) === "free" ? "free" : "tour"));
  const [lessonIdx, setLessonIdx] = useState(() => {
    if (linkedLesson() >= 0) return linkedLesson();
    const n = Number(readLS(LS_LESSON));
    return Number.isInteger(n) && n >= 0 && n < LESSONS.length ? n : 0;
  });
  const [dir, setDir] = useState<1 | -1>(1);
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [sql, setSql] = useState("UPDATE users SET score = score + 1 WHERE id = 1;");
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [indexOpen, setIndexOpen] = useState(true);

  // ---- choreography ----
  const [seq, setSeq] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [spot, setSpot] = useState<Set<RegionId>>(new Set());
  // guided focus: after a tour run, walk the eye through one region at a time
  const [focus, setFocus] = useState<{ beats: Beat[]; idx: number } | null>(null);
  const [focusPaused, setFocusPaused] = useState(false);
  const [walOpenUser, setWalOpenUser] = useState(false);
  const modeRef = useRef<Mode>("tour");
  const timers = useRef<number[]>([]);
  const origin = useRef<HTMLElement | null>(null);

  modeRef.current = mode;
  const setMode = (m: Mode) => {
    setFocus(null);
    setModeState(m);
    writeLS(LS_MODE, m);
  };

  // ---- loading / reconnecting ----
  const load = useCallback(async () => {
    try {
      const [snap, pre] = await Promise.all([api.snapshot(), api.presets()]);
      setSnapshot(snap);
      setPresets(pre);
      setOnline(true);
      setLoadError(null);
    } catch (e) {
      setOnline(false);
      setLoadError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Another tab took the database over: show the "open elsewhere" screen.
  useEffect(() => {
    const lost = () => {
      setOnline(false);
      setLoadError("OPEN_ELSEWHERE");
    };
    window.addEventListener(LOST_EVENT, lost);
    return () => window.removeEventListener(LOST_EVENT, lost);
  }, []);

  useEffect(() => {
    if (online !== false) return;
    const t = window.setInterval(load, 3000);
    return () => window.clearInterval(t);
  }, [online, load]);

  // index section default per lesson
  useEffect(() => {
    if (mode === "tour") setIndexOpen(LESSONS[lessonIdx].aboutIndexes);
    else setIndexOpen(true);
  }, [mode, lessonIdx]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // ---- run ----
  const run = useCallback(
    async (text: string, presetId: string | null): Promise<RunResult | null> => {
      if (!text.trim()) return null;
      const a = document.activeElement;
      origin.current = a instanceof HTMLElement && a.tagName === "BUTTON" ? a : null;
      setRunning(true);
      setRunError(null);
      try {
        const res = await api.run(text);
        timers.current.forEach(clearTimeout);
        timers.current = [];
        setBase(res.before);
        setSnapshot(res.after);
        setLastRun(res);
        setSeq((s) => s + 1);
        setSkipped(false);
        setPlaying(true);
        setSpot(new Set());
        setOnline(true);
        if (!res.ok) setRunError(res.error ?? "statement failed");
        setFocus(null);
        const lesson = lessonForPreset(presetId);
        if (lesson && modeRef.current === "tour" && res.ok && lesson.beats.length) {
          timers.current.push(
            window.setTimeout(() => setFocus({ beats: lesson.beats, idx: 0 }), Math.round(T.cards * 1000) + 350),
          );
        } else if (lesson) {
          timers.current.push(window.setTimeout(() => setSpot(new Set(lesson.spotlight)), Math.round(T.cards * 1000)));
          timers.current.push(window.setTimeout(() => setSpot(new Set()), Math.round(T.cards * 1000) + 3000));
        }
        timers.current.push(window.setTimeout(() => setPlaying(false), T.end * 1000));
        return res;
      } catch (e) {
        setRunError(e instanceof Error ? e.message : String(e));
        api.snapshot().then(
          () => setOnline(true),
          () => setOnline(false),
        );
        return null;
      } finally {
        setRunning(false);
      }
    },
    [],
  );

  // click / Esc anywhere skips the choreography
  useEffect(() => {
    if (!playing || skipped) return;
    const skip = () => setSkipped(true);
    const key = (e: KeyboardEvent) => e.key === "Escape" && skip();
    const t = window.setTimeout(() => {
      window.addEventListener("pointerdown", skip, { once: true });
      window.addEventListener("keydown", key);
    }, 50);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", key);
    };
  }, [playing, skipped]);

  const reset = useCallback(async () => {
    setResetting(true);
    try {
      const snap = await api.reset();
      setSnapshot(snap);
      setBase(null);
      setLastRun(null);
      setRunError(null);
      setSpot(new Set());
      setFocus(null);
      setSeq((s) => s + 1);
    } catch (e) {
      setRunError(e instanceof Error ? e.message : String(e));
    } finally {
      setResetting(false);
    }
  }, []);

  // ---- guided focus ----
  const BEAT_MS = 4200;
  const beat = focus ? focus.beats[focus.idx] : null;
  const nextBeat = useCallback(
    () => setFocus((f) => (f && f.idx + 1 < f.beats.length ? { ...f, idx: f.idx + 1 } : null)),
    [],
  );
  const endFocus = useCallback(() => setFocus(null), []);
  useEffect(() => {
    if (!beat) {
      setSpot(new Set());
      setFocusPaused(false);
      return;
    }
    setSpot(new Set([beat.region]));
    if (beat.region.startsWith("index")) setIndexOpen(true);
    // bring the focused thing into view (after the open/dim transitions start)
    const t = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>('[data-focus-on="true"]');
      if (!el) return;
      // tall things (index section) scroll to the top; small ones to the middle
      const tall = el.getBoundingClientRect().height > window.innerHeight * 0.45;
      el.style.scrollMarginTop = "72px";
      el.scrollIntoView({ block: tall ? "start" : "center", behavior: "smooth" });
    }, 120);
    return () => clearTimeout(t);
  }, [beat]);
  useEffect(() => {
    if (!focus || focusPaused) return;
    const t = window.setTimeout(nextBeat, BEAT_MS);
    return () => clearTimeout(t);
  }, [focus, focusPaused, nextBeat]);
  useEffect(() => {
    if (!focus) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") endFocus();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [focus, endFocus]);

  // ---- tour ----
  const lesson = LESSONS[lessonIdx];
  const presetById = useMemo(() => new Map(presets.map((p) => [p.id, p])), [presets]);
  const lessonSql = presetById.get(lesson.presetId)?.sql ?? null;

  const goLesson = useCallback((i: number) => {
    const n = Math.max(0, Math.min(LESSONS.length - 1, i));
    setLessonIdx((cur) => {
      setDir(n >= cur ? 1 : -1);
      return n;
    });
    writeLS(LS_LESSON, String(n));
    setRunError(null);
    setFocus(null);
  }, []);

  const runLesson = useCallback(async () => {
    if (!lessonSql) return;
    const idx = lessonIdx;
    const res = await run(lessonSql, lesson.presetId);
    if (res) setCompleted((s) => new Set(s).add(idx));
  }, [lessonSql, lessonIdx, lesson.presetId, run]);

  const startOver = useCallback(async () => {
    await reset();
    setCompleted(new Set());
    goLesson(0);
  }, [reset, goLesson]);

  // keyboard: ← / → between lessons; ⌘/Ctrl+Enter runs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.isContentEditable);
      if (typing) return;
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (running || !online) return;
        if (mode === "tour") runLesson();
        else run(sql, activePreset);
        return;
      }
      if (mode !== "tour" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") goLesson(lessonIdx + 1);
      if (e.key === "ArrowLeft") goLesson(lessonIdx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, lessonIdx, goLesson, runLesson, run, sql, activePreset, running, online]);

  // ---- derived ----
  const diff = useMemo(() => (snapshot ? diffSnapshots(base, snapshot) : null), [base, snapshot]);
  const insights = useMemo(() => {
    if (!lastRun) return null;
    const d = base === lastRun.before && diff ? diff : diffSnapshots(lastRun.before, lastRun.after);
    return narrate(lastRun, d);
  }, [lastRun, base, diff]);

  const records = lastRun?.wal.records ?? [];
  const isVacuum = records.some((r) => VACUUM_RE.test(`${r.rmgr}/${r.type}`));
  const hotNoIndex = records.some((r) => r.rmgr === "Heap" && r.type.startsWith("HOT_UPDATE")) && (diff?.counts.indexNew ?? 0) === 0;

  const stage: Stage = useMemo(
    () => ({
      ...STAGE_DEFAULT,
      seq,
      instant: reduce || skipped,
      playing,
      spotlight: spot,
      vacuum: isVacuum && playing,
      hotNoIndex: hotNoIndex && playing,
      focusing: !!beat,
    }),
    [seq, reduce, skipped, playing, spot, isVacuum, hotNoIndex, beat],
  );

  const spottedCards = useMemo(() => {
    const out = new Set<string>();
    if (!snapshot || !diff || spot.size === 0) return out;
    for (const p of snapshot.pages)
      for (const it of p.items) {
        const k = itemKey(p.blkno, it.lp);
        const ch = diff.items.get(k);
        if (
          (spot.has("tuple:new") && ch === "new") ||
          (spot.has("tuple:xmax") && diff.xmaxChanged.has(k)) ||
          (spot.has("tuple:heapOnly") && ch === "new" && it.flags.heapOnly) ||
          (spot.has("tuple:dead") && !!ch && it.lpFlag === "normal" && !it.visible)
        )
          out.add(k);
      }
    return out;
  }, [snapshot, diff, spot]);

  const pageSpot = spot.has("pagemap") || spot.has("pagemap:free") || spot.has("pagemap:lp");
  const region = beat?.region ?? "";
  const walBeat = region.startsWith("wal");
  const walOpen = !simple || walOpenUser || walBeat;

  return (
    // Simple view: framer skips every movement (slides, scale, layout jumps) and keeps only fades.
    <MotionConfig reducedMotion={simple ? "always" : "user"}>
      <StageProvider value={stage}>
        <HoverProvider>
          <div className="flex h-full min-w-0 flex-col bg-ground text-dim">
            <PortfolioBanner />
            <TopBar online={online} resetting={resetting} onReset={reset} table={snapshot?.table} version={snapshot?.serverVersion} />

            {online === false || (!snapshot && online !== null) ? (
              <main className="min-h-0 flex-1">
                <EmptyState error={loadError} onRecovered={load} />
              </main>
            ) : !snapshot ? (
              <main className="min-h-0 flex-1">
                <BootScreen />
              </main>
            ) : (
              <main className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(380px,5fr)_7fr] lg:overflow-hidden">
                {/* ---------------- left ---------------- */}
                <div className="min-w-0 border-rule lg:overflow-y-auto lg:border-r">
                  <div className="space-y-9 p-6 pb-44">
                    <div className="flex items-center justify-between gap-4">
                      <ModeToggle mode={mode} onChange={setMode} />
                      {simple ? null : (
                        <span className="font-mono text-[11px] text-faint">
                          {mode === "tour" ? "guided · 11 lessons" : "write any SQL against users"}
                        </span>
                      )}
                    </div>

                    {mode === "tour" ? (
                      <Dim on={false} level={0.3}>
                      <LessonCard
                        lessons={LESSONS}
                        index={lessonIdx}
                        dir={dir}
                        sql={lessonSql}
                        ran={completed.has(lessonIdx)}
                        running={running}
                        disabled={!online}
                        error={runError}
                        completed={completed}
                        onRun={runLesson}
                        onNext={() => goLesson(lessonIdx + 1)}
                        onBack={() => goLesson(lessonIdx - 1)}
                        onStartOver={startOver}
                        onFreePlay={() => setMode("free")}
                        simple={simple}
                        focusing={!!beat}
                      />
                      </Dim>
                    ) : (
                      <>
                        <Console
                          sql={sql}
                          onChange={(v) => {
                            setSql(v);
                            if (activePreset && presetById.get(activePreset)?.sql !== v) setActivePreset(null);
                          }}
                          onRun={() => run(sql, activePreset)}
                          running={running}
                          disabled={!online}
                          error={runError}
                          meta={lastRun ? `${lastRun.command ?? ""} ${lastRun.durationMs.toFixed(1)} ms`.trim() : null}
                        />
                        <Presets
                          presets={presets}
                          activeId={activePreset}
                          disabled={running || !online}
                          onPick={(p) => {
                            setSql(p.sql);
                            setActivePreset(p.id);
                            run(p.sql, p.id);
                          }}
                        />
                      </>
                    )}

                    <Dim on={walBeat} className="space-y-9">
                    {simple && mode === "tour" ? null : <Narrator insights={insights} sql={lastRun?.sql} />}

                    <Section
                      title="What was logged"
                      tech={<Term k="wal">WAL</Term>}
                      collapsible={simple}
                      open={walOpen}
                      onToggle={setWalOpenUser}
                      meta={lastRun ? `${lastRun.wal.records.filter((r) => !r.background).length} records · ${lastRun.wal.bytes} B` : null}
                    >
                      <WalStream run={lastRun} />
                    </Section>

                    </Dim>

                    <Dim on={false}>
                      <ResultTable run={lastRun} />
                    </Dim>
                  </div>
                </div>

                {/* ---------------- right ---------------- */}
                <div id="right-col" className="min-w-0 lg:overflow-y-auto">
                  <div className="dotgrid min-h-full space-y-10 p-6 pb-44">
                    <Dim on={region.startsWith("stats")}>
                      <Section title="Table at a glance" tech="pg_stat_user_tables" collapsible={false}>
                        <StatsStrip snapshot={snapshot} walBytes={lastRun?.wal.bytes ?? null} />
                      </Section>
                    </Dim>

                    {snapshot.pages.length === 0 ? (
                      <p className="border border-dashed border-rule px-4 py-6 text-[13px] text-faint">
                        The table has no heap pages yet — insert a row to allocate page 0.
                      </p>
                    ) : (
                      snapshot.pages.map((page) => (
                        <HeapPageView
                          key={page.blkno}
                          page={page}
                          prevPage={base?.pages.find((p) => p.blkno === page.blkno)}
                          diff={base ? diff : null}
                          spotFor={(k) => spottedCards.has(k)}
                          spotMap={pageSpot}
                          spotVm={spot.has("vm")}
                          focusRegion={region}
                        />
                      ))
                    )}

                    <Dim on={region.startsWith("index")}>
                    <Section
                      title="Index entries"
                      tech="btree leaf pages"
                      open={indexOpen}
                      onToggle={setIndexOpen}
                      spot={spot.has("index") || spot.has("index:none")}
                      meta={`${snapshot.indexes.length} indexes`}
                    >
                      <div className="space-y-6">
                        {hotNoIndex && lastRun ? (
                          <p className="border-l-2 border-lemon bg-well py-2 pl-3 pr-3 text-[12.5px] text-bone">
                            No new index entries — this <Term k="hot">HOT update</Term> skipped every index.
                          </p>
                        ) : null}
                        {snapshot.indexes.map((ix) => (
                          <IndexStrip key={ix.name} ix={ix} diff={base ? diff : null} spotNew={spot.has("index:new")} />
                        ))}
                        <p className={`text-[12px] text-faint ${simple ? "hidden" : ""}`}>
                          HOT updates don't add entries here; regular updates do. Hover an entry to see the tuple it points to.
                        </p>
                      </div>
                    </Section>
                    </Dim>
                  </div>
                </div>
              </main>
            )}
          </div>
          <FocusCaption
            beat={beat}
            index={focus?.idx ?? 0}
            total={focus?.beats.length ?? 0}
            ms={BEAT_MS}
            paused={focusPaused}
            onPause={setFocusPaused}
            onNext={nextBeat}
            onSkip={endFocus}
          />
          {simple ? null : <Flights run={lastRun} origin={origin.current} />}
          <HoverLink />
        </HoverProvider>
      </StageProvider>
    </MotionConfig>
  );
}
