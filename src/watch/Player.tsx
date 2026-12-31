import type { RunResult, Snapshot } from "@shared/types";
import { Captions, Maximize, Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { C, G, Stroke, Time, measure } from "./ink";
import { live } from "./live";
import type { Extra } from "./probe";
import { LiveStage, type Run } from "./LiveStage";
import { StopPanel } from "./StopPanel";
import type { Cue, Episode } from "./types";
import { useWalk } from "./Walk";
import { WordList, WordStrip } from "./WordCards";
import { heardIn, type Word } from "./words";

/** how long the drawing takes to show what a statement did, before the words appear */
const TELL: Record<string, (r: RunResult | null) => number> = {
  table: () => 0.9,
  page: () => 2.7,
  index: () => 4.4,
  wal: (r) => 1.4 + Math.min(5, r?.wal.records.filter((w) => !w.background).length ?? 0) * 0.7,
  runs: () => 1,
  crash: () => 1.8,
  tree: () => 5.8,
  walk: () => 0,
  levels: (r) => (r ? 2.6 : 0),
  explain: (r) => 1.2 + Math.min(12, r?.rows?.length ?? 0) * 0.5,
  plan: () => 2.2,
  size: () => 1,
  duo: () => 1.4,
};
/** the film stops just before the scene fades, so its last drawing is what you were looking at */
const BEFORE_FADE = 0.45;

const SPEEDS = [1, 0.8, 1.25, 1.5];

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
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
export const isDone = (id: string) => readLS(`pgxray.learn.${id}`) === "done";

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 760px)").matches);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 760px)");
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return narrow;
}

function NavStrip({ items, current, at }: { items: string[]; current: string | null; at: number }) {
  if (!current) return null;
  const gap = 58;
  const widths = items.map((n) => measure(n, 27, 600) + n.length * 1.6);
  let x = 960 - (widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1)) / 2;
  const now = items.indexOf(current);
  return (
    <>
      {items.map((n, i) => {
        const left = x;
        x += widths[i] + gap;
        return (
          <g key={n}>
            <text x={left} y={62} fontSize={27} fontWeight={600} letterSpacing={1.6} fill={i === now ? C.lemon : i < now ? "#A9A79C" : "#62615A"} fontFamily='"Shantell Sans Variable"'>{n}</text>
            {i === now ? <Stroke d={`M ${left} 78 Q ${left + widths[i] / 2} 85 ${left + widths[i]} 77`} color={C.lemon} at={at} dur={0.4} /> : null}
          </g>
        );
      })}
    </>
  );
}

export function Player({ episode, next, startAt }: { episode: Episode; next?: Episode; startAt?: string }) {
  const { script, timings } = episode;
  const audio = useRef<HTMLAudioElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [fonts, setFonts] = useState(false);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cc, setCc] = useState(() => readLS("pgxray.learn.cc") === "on");
  const [stopAt, setStopAt] = useState<string | null>(null);
  const [passed, setPassed] = useState<Set<string>>(new Set());
  const [scale, setScale] = useState(1);
  const narrow = useNarrow();
  const [speed, setSpeed] = useState(() => SPEEDS.find((x) => String(x) === readLS("pgxray.learn.speed")) ?? 1);
  /** the word list is open; a word if one of them was asked for */
  const [asked, setAsked] = useState<Word | true | null>(null);
  const wasPlaying = useRef(false);
  const heard = useMemo(() => heardIn(episode), [episode]);
  const last = useRef(0);
  const lastWall = useRef(0);

  // ---- the live stop ----
  const [before, setBefore] = useState<Snapshot | null>(null);
  const [after, setAfter] = useState<Snapshot | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [sql, setSql] = useState("");
  const [guess, setGuess] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [extra, setExtra] = useState<Extra>({});
  const [shown, setShown] = useState(0); // steps of a two-person stop
  const [beat, setBeat] = useState(0); // restarts the live clock
  const [lt, setLt] = useState(0);
  const visit = useRef(0);

  const stops = useMemo(() => timings.scenes.filter((s) => episode.stops[s.id]).map((s) => ({ id: s.id, at: s.end - BEFORE_FADE, end: s.end })), [timings, episode]);
  const stop = stopAt ? episode.stops[stopAt] : null;
  const walk = useWalk(!!stop?.walk && !!before, stop?.walk ?? 1, () => setBeat((b) => b + 1));
  const episodeView = useRef("");
  episodeView.current = stop?.view ?? "";

  const seek = useCallback((to: number) => {
    const a = audio.current;
    if (!a) return;
    visit.current++;
    setStopAt(null);
    setEnded(false);
    a.currentTime = to;
    last.current = to;
    setT(to);
  }, []);

  useEffect(() => {
    let on = true;
    Promise.all(['500 40px "Shantell Sans Variable"', '700 40px "Shantell Sans Variable"', '500 40px "JetBrains Mono Variable"'].map((f) => document.fonts.load(f)))
      .catch(() => undefined)
      .then(() => {
        if (!on) return;
        setFonts(true);
        const from = startAt && timings.scenes.find((x) => x.id === startAt);
        if (from) seek(from.start);
        // Arriving by a click counts as permission to play; a direct visit gets the play button.
        void audio.current?.play().catch(() => undefined);
      });
    live.warm();
    return () => {
      on = false;
    };
    // a new address makes a new player, see WatchPage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const a = audio.current;
    if (a) a.playbackRate = a.defaultPlaybackRate = speed;
    writeLS("pgxray.learn.speed", String(speed));
  }, [speed]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1920));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const openStop = useCallback(
    (id: string) => {
      const s = episode.stops[id];
      const me = ++visit.current;
      setStopAt(id);
      setBefore(null);
      setAfter(null);
      setResult(null);
      setRuns([]);
      setExtra({});
      setShown(0);
      setGuess(null);
      setProblem(null);
      setSql(s.sql);
      setBusy(false);
      setBeat((b) => b + 1);
      if (!s.sql && !s.walk) return;
      live.prepare(s.setup).then(
        (snap) => {
          if (visit.current !== me) return;
          setBefore(snap);
          setBeat((b) => b + 1);
        },
        (e) => visit.current === me && setProblem(`Postgres couldn't start here: ${e instanceof Error ? e.message : String(e)}`),
      );
    },
    [episode],
  );

  // ---- time ----
  const tick = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    const now = a.currentTime;
    // Media keys can jump too. Only playing past a stop opens it, so compare with the time that really passed.
    const wall = performance.now() / 1000;
    const played = now - last.current <= wall - lastWall.current + 0.75;
    lastWall.current = wall;
    const hit = !a.paused && played && stops.find((s) => last.current < s.at && now >= s.at);
    if (hit) {
      a.pause();
      a.currentTime = hit.at;
      last.current = hit.at;
      setT(hit.at);
      openStop(hit.id);
      return;
    }
    last.current = now;
    setT(now);
  }, [stops, openStop]);

  useEffect(() => {
    if (!playing) return;
    let raf = requestAnimationFrame(function loop() {
      tick();
      raf = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing, tick]);

  useEffect(() => {
    const t0 = performance.now();
    setLt(0);
    if (!stopAt) return;
    let raf = requestAnimationFrame(function loop() {
      const s = (performance.now() - t0) / 1000;
      setLt(s);
      if (s < 9) raf = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(raf);
  }, [beat, stopAt]);

  const toggle = useCallback(() => {
    const a = audio.current;
    if (!a || stopAt) return;
    if (a.paused) void a.play().catch(() => undefined);
    else a.pause();
  }, [stopAt]);

  /** back to the start of this sentence, or to the one before if it has just begun */
  const again = useCallback(() => {
    const starts = Object.values(timings.lines).map(([from]) => from).sort((x, y) => x - y);
    seek(Math.max(0, (starts.findLast((x) => x < last.current - 1.5) ?? 0) - 0.05));
    void audio.current?.play().catch(() => undefined);
  }, [timings, seek]);

  const ask = useCallback((w: Word | true) => {
    wasPlaying.current = !!audio.current && !audio.current.paused;
    audio.current?.pause();
    setAsked(w);
  }, []);
  const unask = useCallback(() => {
    setAsked(null);
    if (wasPlaying.current) void audio.current?.play().catch(() => undefined);
  }, []);

  const carryOn = useCallback(() => {
    const s = stops.find((x) => x.id === stopAt);
    if (!s) return;
    setPassed((p) => new Set(p).add(s.id));
    seek(s.end);
    void audio.current?.play().catch(() => undefined);
  }, [stops, stopAt, seek]);

  const run = useCallback(
    async (text: string) => {
      const me = visit.current;
      setBusy(true);
      setProblem(null);
      try {
        const { result: r, extra: more } = await live.run(text, episodeView.current);
        if (visit.current !== me) return;
        setBefore(r.before);
        setAfter(r.after);
        setResult(r);
        setExtra(more);
        setRuns((list) => (r.ok ? [...list, { sql: r.sql, bytes: r.wal.bytes, copied: r.wal.records.some((w) => w.fpiLength > 2000), extra: more }] : list));
        if (!r.ok) setProblem(`Postgres says: ${r.error}`);
        setBeat((b) => b + 1);
      } catch (e) {
        if (visit.current === me) setProblem(e instanceof Error ? e.message : String(e));
      } finally {
        if (visit.current === me) setBusy(false);
      }
    },
    [],
  );

  const onGuess = (i: number) => {
    setGuess(i);
    if (stop?.sql) void run(stop.sql);
    else {
      if (stop?.duo) setShown((n) => n + 1);
      setBeat((b) => b + 1);
    }
  };
  const onNext = () => {
    setShown((n) => n + 1);
    setBeat((b) => b + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (asked) {
        if (e.key === "Escape") unask();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest("textarea, input"))) return;
      if (e.key === " " && !(e.target instanceof HTMLElement && e.target.closest("button, a"))) {
        e.preventDefault();
        toggle();
      } else if (e.key === "ArrowRight") seek(Math.min(timings.duration - 0.1, last.current + 5));
      else if (e.key === "ArrowLeft") seek(Math.max(0, last.current - 5));
      else if (e.key === "r" && !stopAt) again();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, seek, again, unask, asked, stopAt, timings]);

  // ---- what is on screen ----
  const at = Math.max(0, timings.scenes.findIndex((s) => t < s.end));
  const scene = timings.scenes[t >= timings.duration ? timings.scenes.length - 1 : at];
  const meta = script.scenes.find((s) => s.id === scene.id)!;
  const prevNav = script.scenes[script.scenes.indexOf(meta) - 1]?.nav;
  const Draw = episode.scenes[scene.id];
  const cue = useMemo(() => {
    const line = (id: string) => {
      const l = timings.lines[id];
      if (!l) throw new Error(`no line "${id}"`);
      return l;
    };
    const c = ((id: string, frac = 0) => {
      const [a, b] = line(id);
      return a + (b - a) * frac;
    }) as Cue;
    c.end = (id) => line(id)[1];
    c.start = scene.start;
    c.stop = scene.end;
    return c;
  }, [timings, scene]);
  const caption = useMemo(() => {
    const l = meta.lines.findLast(([id]) => t >= timings.lines[id][0] - 0.05);
    return l && t < timings.lines[l[0]][1] + 0.5 ? l[1] : null;
  }, [meta, timings, t]);

  const told = !!stop && lt >= (TELL[stop.view]?.(result) ?? 1) && (stop.walk ? !!walk.found : stop.sql ? !!result : stop.duo ? shown > 0 : guess !== null);
  const isLast = scene === timings.scenes.at(-1);
  const viewBox = stop && narrow ? "40 120 1160 920" : "0 0 1920 1080";

  const panel = stop ? (
    <StopPanel stop={stop} sql={sql} onSql={setSql} guess={guess} onGuess={onGuess} onRun={run} busy={busy} walk={walk} onWord={ask} ready={(!stop.sql && !stop.walk) || !!before} problem={problem} before={before} result={result} told={told} shown={shown} onNext={onNext} onContinue={carryOn} />
  ) : null;

  return (
    <div ref={wrap} className="ink flex h-full flex-col">
      <audio
        ref={audio}
        src={episode.audio}
        preload="auto"
        onPlay={() => { setPlaying(true); setEnded(false); }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={tick}
        onError={() => setFailed(true)}
        onEnded={() => { setPlaying(false); setEnded(true); setT(timings.duration); writeLS(`pgxray.learn.${episode.id}`, "done"); }}
      />
      <header className="flex h-12 shrink-0 items-center gap-4 px-4">
        <a href="#learn" className="ink-link shrink-0 text-[16px]">All lessons</a>
        <h1 className="truncate text-[17px]">{episode.title}</h1>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto">
        <div className="w-full shrink-0" style={{ maxWidth: "calc((100dvh - 172px) * 16 / 9)" }}>
          <div ref={stage} className={stop ? "ink-stage ink-stage-stop" : "ink-stage"} style={stop && narrow ? { aspectRatio: "1160 / 920" } : undefined}>
            {fonts ? (
              <svg viewBox={viewBox} role="img" aria-label={stop ? stop.title : meta.title}>
                {stop ? (
                  <>
                    <NavStrip items={script.nav} current={meta.nav} at={-9} />
                    <Time.Provider value={lt}>
                      <LiveStage stop={stop} before={before} after={after} result={result} runs={runs} answered={guess !== null} narrow={narrow} extra={extra} duo={{ shown }} walk={walk} />
                    </Time.Provider>
                  </>
                ) : (
                  <Time.Provider value={t}>
                    <NavStrip items={script.nav} current={meta.nav} at={meta.nav === prevNav ? -9 : scene.start + 0.1} />
                    <G key={scene.id} out={isLast ? undefined : scene.end - 0.35}>
                      <Draw c={cue} />
                    </G>
                  </Time.Provider>
                )}
              </svg>
            ) : null}
            {!stop ? <button type="button" className="ink-tap" onClick={toggle} aria-label={playing ? "Pause" : "Play"} tabIndex={-1} /> : null}
            {!stop && !playing && !ended && fonts ? (
              <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
                {t < 0.1 ? <span className="ink-btn ink-main" style={{ fontSize: Math.max(18, 44 * scale) }}>{failed ? "The sound couldn't load" : "Start"}</span> : null}
              </span>
            ) : null}
            {ended ? (
              <div className="absolute inset-0 grid place-items-center bg-black/90">
                <div className="ink-panel items-center text-center" style={{ fontSize: Math.max(16, 38 * scale) }}>
                  <h2>{next ? "Ready for the next one?" : "That's all, for now"}</h2>
                  {next ? <p className="ink-dim">{next.title}</p> : null}
                  <div className="ink-next justify-center">
                    <a className="ink-btn ink-main !text-black !no-underline" href={next ? `#learn/${next.id}` : "#lab"}>{next ? "Watch it" : "Open the lab"}</a>
                    <button type="button" className="ink-btn" onClick={() => { seek(0); void audio.current?.play(); }}>Watch again</button>
                  </div>
                </div>
              </div>
            ) : null}
            {stop && !narrow ? <div className="absolute overflow-y-auto" style={{ left: "59.5%", right: "3%", top: "14.5%", maxHeight: "84%", fontSize: 33 * scale, padding: 6 }}>{panel}</div> : null}
            {asked ? <WordList heard={heard} title={episode.title} focus={asked === true ? null : asked} size={Math.max(16, 32 * scale)} onClose={unask} /> : null}
            {cc && caption && !stop && !ended ? <div className="ink-cc" style={{ containerType: "inline-size" }}><span>{caption}</span></div> : null}
          </div>
          <WordStrip heard={heard} t={t} quiet={!!stop || ended} onWord={ask} />
          {stop && narrow ? <div className="px-4 pb-6 pt-2 text-[17px]">{panel}</div> : null}
        </div>
      </div>

      <div className="ink-bar shrink-0">
        <button type="button" className="ink-icon" onClick={toggle} disabled={!!stop} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}</button>
        <button type="button" className="ink-icon" onClick={again} disabled={!!stop} aria-label="Say that again" title="Say that again (R)"><RotateCcw size={20} /></button>
        <span className="ink-time">{clock(t)} / {clock(timings.duration)}</span>
        <div className="ink-track">
          {timings.scenes.map((s) => {
            const title = script.scenes.find((x) => x.id === s.id)!.title;
            const p = Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)));
            return (
              <button
                key={s.id}
                type="button"
                className="ink-seg"
                style={{ flexGrow: s.end - s.start, flexBasis: 0 }}
                aria-label={`${title}, ${clock(s.start)}`}
                aria-current={s === scene ? "step" : undefined}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const f = e.detail === 0 ? 0 : (e.clientX - r.left) / r.width;
                  seek(f < 0.12 ? s.start : s.start + f * (s.end - s.start - 0.6));
                }}
              >
                <span><i style={{ width: `${p * 100}%` }} /></span>
                {episode.stops[s.id] ? <b data-done={passed.has(s.id)} /> : null}
                <em data-left={s.start + s.end > timings.duration || undefined}>{title}</em>
              </button>
            );
          })}
        </div>
        <button type="button" className="ink-icon ink-speed" aria-label={`Speed: ${speed}. Change it`} title="Speed" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}>{`${speed}×`}</button>
        <button type="button" className="ink-icon" aria-pressed={cc} aria-label="Captions" onClick={() => setCc((v) => { writeLS("pgxray.learn.cc", v ? "off" : "on"); return !v; })}><Captions size={22} /></button>
        <button type="button" className="ink-icon" aria-label="Full screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen())}><Maximize size={20} /></button>
      </div>
    </div>
  );
}
