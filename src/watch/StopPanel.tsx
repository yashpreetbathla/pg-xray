import type { RunResult, Snapshot } from "@shared/types";
import { useEffect, useRef } from "react";
import { newEntries } from "./page";
import { tip } from "@/lib/tips";
import type { Stop } from "./types";
import { WalkPanel, type WalkState } from "./Walk";
import { Terms } from "./WordCards";
import type { Word } from "./words";

type Props = {
  stop: Stop;
  sql: string;
  onSql: (sql: string) => void;
  guess: number | null;
  onGuess: (i: number) => void;
  onRun: (sql: string) => void;
  busy: boolean;
  ready: boolean;
  problem: string | null;
  before: Snapshot | null;
  result: RunResult | null;
  /** the drawing has finished showing what happened */
  told: boolean;
  shown: number;
  onNext: () => void;
  onContinue: () => void;
  walk: WalkState;
  onWord: (w: Word) => void;
};

/** What the statement did, in the words of the film. */
function findings(stop: Stop, before: Snapshot, r: RunResult): string[] {
  if (!["page", "index", "wal"].includes(stop.view)) return [];
  const added = newEntries(r.before ?? before, r.after);
  const out: string[] = [];
  if (stop.view === "wal") {
    const n = r.wal.records.filter((w) => !w.background).length;
    if (n) out.push(`${n} ${n === 1 ? "note" : "notes"}, ${r.wal.bytes.toLocaleString("en-US")} bytes`);
    return out;
  }
  const items = (s: Snapshot) => s.pages.flatMap((p) => p.items.map((i) => ({ key: `(${p.blkno},${i.lp})`, i })));
  const old = new Map(items(r.before).map((x) => [x.key, x.i]));
  const born = items(r.after).filter(({ key, i }) => i.lpFlag === "normal" && old.get(key)?.lpFlag !== "normal");
  const stamped = items(r.after).filter(({ key, i }) => i.lpFlag === "normal" && old.get(key)?.lpFlag === "normal" && old.get(key)?.xmax !== i.xmax);
  const freed = items(r.after).filter(({ key, i }) => i.lpFlag !== "normal" && old.get(key)?.lpFlag === "normal");
  if (born.length === 1) out.push(`new row at ${born[0].key}, written by ${born[0].i.xmin}`);
  else if (born.length) out.push(`${born.length} new rows`);
  const locked = stamped.filter(({ i }) => i.flags.xmaxLockOnly);
  const replaced = stamped.filter(({ i }) => !i.flags.xmaxLockOnly && i.xmax !== "0");
  if (locked.length) out.push(`${locked.length === 1 ? `row at ${locked[0].key} is` : `${locked.length} rows are`} only locked, by ${locked[0].i.xmax}`);
  if (replaced.length === 1) out.push(`old row at ${replaced[0].key}: xmax is now ${replaced[0].i.xmax}`);
  else if (replaced.length) out.push(`${replaced.length} old rows got an xmax`);
  const iced = items(r.after).filter(({ key, i }) => i.flags.xminFrozen && !old.get(key)?.flags.xminFrozen);
  if (iced.length) out.push(`${iced.length} ${iced.length === 1 ? "row is" : "rows are"} frozen now`);
  if (freed.length) out.push(`${freed.length} dead ${freed.length === 1 ? "row" : "rows"} removed`);
  if (born.length) out.push(`${added === 0 ? "no" : added} new index ${added === 1 ? "entry" : "entries"}`);
  if (!out.length) out.push("nothing changed on the page");
  return out;
}

export function StopPanel({ stop, sql, onSql, guess, onGuess, onRun, busy, ready, problem, before, result, told, shown, onNext, onContinue, walk, onWord }: Props) {
  const hint = problem && tip(problem, sql, stop.setup.some((s) => s.includes("CREATE TABLE people")));
  const steps = stop.duo?.steps;
  const said = useRef<HTMLDivElement>(null);
  // the button at the bottom stays in place, so what Postgres said has to come out from behind it
  const news = told ? `${result?.sql ?? ""}${shown}${guess}${walk.found ? walk.key : ""}` : (problem ?? walk.wrong?.why ?? null);
  useEffect(() => {
    if (news !== null) said.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [news]);
  const over = !!steps && shown >= steps.length;
  const asking = !!stop.guess && guess === null && (!steps || shown === (stop.guess.before ?? steps.length - 1));
  const right = stop.guess && guess === stop.guess.right;
  const answered = stop.walk ? !!walk.found : steps ? over && told : stop.guess ? guess !== null && (told || !!problem) : told;
  /** what this statement asks for; gone as soon as the viewer changes it */
  const says = [...(stop.chips ?? []), { sql: stop.sql, says: stop.says }].find((c) => c.says && c.sql === sql)?.says;
  const editable = !!stop.sql && !asking;
  return (
    <div className="ink-panel">
      <h2>{stop.title}</h2>
      <p className="ink-dim"><Terms onWord={onWord}>{stop.ask}</Terms></p>

      {stop.walk ? <WalkPanel walk={walk} /> : null}

      {stop.sql && asking ? <pre className="ink-code">{stop.sql}</pre> : null}
      {stop.sql && asking && says ? <p className="ink-says"><Terms onWord={onWord}>{says}</Terms></p> : null}

      {stop.guess && asking ? (
        <div className="ink-options" role="group" aria-label="Your guess">
          {stop.guess.options.map((o, i) => <button key={o} type="button" className="ink-btn" disabled={!ready} onClick={() => onGuess(i)}>{o}</button>)}
        </div>
      ) : null}

      {editable ? (
        <form onSubmit={(e) => { e.preventDefault(); onRun(sql); }}>
          {stop.chips && (!stop.guess || answered) ? (
            <div className="ink-chips">
              {stop.chips.map((c) => <button key={c.label} type="button" className="ink-chip" disabled={busy || !ready} onClick={() => { onSql(c.sql); onRun(c.sql); }}>{c.label}</button>)}
            </div>
          ) : null}
          <textarea
            aria-label="SQL"
            className="ink-code"
            rows={Math.max(2, sql.split("\n").reduce((sum, l) => sum + Math.max(1, Math.ceil(l.length / 42)), 0))}
            spellCheck={false}
            value={sql}
            onChange={(e) => onSql(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                onRun(sql);
              }
            }}
          />
          {says ? <p className="ink-says"><Terms onWord={onWord}>{says}</Terms></p> : null}
          <button type="submit" className={`ink-btn ${result ? "" : "ink-main"}`} disabled={busy || !ready || !sql.trim()}>{!ready ? "Postgres is starting…" : busy ? "Running…" : result ? "Run it again" : "Run it"}</button>
        </form>
      ) : null}

      {steps && !asking && !over ? (
        <div>
          <pre className="ink-code">{steps[shown].sql}</pre>
          <button type="button" className="ink-btn ink-main mt-[0.7em]" onClick={onNext}>{`Next: ${stop.duo!.names[steps[shown].who === "a" ? 0 : 1]} runs this`}</button>
        </div>
      ) : null}

      <div ref={said} aria-live="polite" className="ink-said">
        {problem ? <p className="ink-red">{problem}</p> : null}
        {hint && !stop.fails ? <p>{hint}</p> : null}
        {stop.guess && guess !== null && (answered || (!!steps && told)) && (!result || result.sql === stop.sql) ? <p><b className={right ? "ink-green" : "ink-orange"}>{right ? "Right. " : "Not quite. "}</b><Terms onWord={onWord}>{stop.guess.why}</Terms></p> : null}
        {result?.ok && before && told ? findings(stop, before, result).map((f) => <p key={f} className="ink-found">{f}</p>) : null}
        {stop.after && ((steps && over && told) || (!stop.guess && result?.ok && told && (stop.view !== "page" || result.sql === stop.sql))) ? <p><Terms onWord={onWord}>{stop.after}</Terms></p> : null}
      </div>

      <div className="ink-next">
        <button type="button" className={`ink-btn ${answered || result ? "ink-main" : "ink-quiet"}`} onClick={onContinue}>{answered || result ? "Keep watching" : "Skip"}</button>
        {steps ? <span className="ink-dim">{`recorded from two real ${stop.duo!.names[0] === "primary" ? "servers" : "connections"}`}</span> : null}
        {stop.link && (answered || result) ? <a href={stop.link.href}>{stop.link.label}</a> : null}
      </div>
    </div>
  );
}
