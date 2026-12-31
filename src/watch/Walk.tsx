import { useCallback, useEffect, useRef, useState } from "react";
import { Arrow, Box, C, G, Write } from "./ink";
import { live } from "./live";
import { follow, type SignPage } from "./probe";

/** The viewer walks down a real B-tree: read the signs on the page, and choose where to go. */

const TOP = 200_000;
const SHOWN = 7;
const n = (x: number) => x.toLocaleString("en-US");

type Visited = { page: SignPage; low: number | null };
export type WalkState = {
  key: number;
  trail: Visited[];
  wrong: { i: number; why: string } | null;
  found: Record<string, unknown> | null;
  error: string | null;
  choose: (i: number) => void;
  start: (key: number) => void;
};

export function useWalk(ready: boolean, first: number, onStep: () => void): WalkState {
  const [key, setKey] = useState(first);
  const [trail, setTrail] = useState<Visited[]>([]);
  const [wrong, setWrong] = useState<WalkState["wrong"]>(null);
  const [found, setFound] = useState<WalkState["found"]>(null);
  const [error, setError] = useState<string | null>(null);
  const turn = useRef(0);
  const step = useRef(onStep);
  step.current = onStep;

  const load = useCallback(async <T,>(ask: Promise<T>, then: (value: T) => void) => {
    const me = ++turn.current;
    try {
      const value = await ask;
      if (turn.current !== me) return;
      then(value);
      step.current();
    } catch (e) {
      if (turn.current === me) setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const start = useCallback((to: number) => {
    setKey(to);
    setWrong(null);
    setFound(null);
    setError(null);
    void load(live.signs("people_pkey"), (page) => setTrail([{ page, low: null }]));
  }, [load]);

  useEffect(() => {
    turn.current++;
    setTrail([]);
    // the number is on the screen before the table is ready
    setKey(first);
    if (ready) start(first);
  }, [ready, first, start]);

  const choose = (i: number) => {
    const here = trail.at(-1);
    if (!here || found) return;
    const { signs, level } = here.page;
    const right = follow(signs, key);
    const sign = signs[i];
    if (i !== right) {
      const next = signs[i + 1]?.from;
      setWrong({ i, why: level === 0 ? `That's number ${n(sign.from ?? 0)}. You want ${n(key)}.` : i > right ? `This sign starts at ${n(sign.from ?? 0)}. Your number is smaller. That's too far.` : `The next sign says ${n(next ?? 0)}. That's not too big for you, either. So you can go further.` });
      return;
    }
    setWrong(null);
    if (level === 0) void load(live.rowAt("people", sign.blk, sign.slot), setFound);
    else void load(live.signs("people_pkey", sign.blk), (page) => setTrail((t) => [...t, { page, low: sign.from ?? here.low }]));
  };
  return { key, trail, wrong, found, error, choose, start };
}

const nameOf = (level: number, i: number) => (i === 0 ? "the root" : level === 0 ? "a leaf" : "more signposts");

export function WalkStage({ walk, x, y, w }: { walk: WalkState; x: number; y: number; w: number }) {
  const { trail, key, wrong, found } = walk;
  const here = trail.at(-1);
  if (!here) return <Write x={x + w / 2} y={540} size={46} color={C.gray} anchor="middle" at={0.2}>200,000 people are moving in…</Write>;
  const { page, low } = here;
  const right = follow(page.signs, key);
  // the right sign isn't always in the same place, or you wouldn't have to read
  const from = Math.max(0, Math.min(page.signs.length - SHOWN, right - 1 - ((key + page.level * 2) % 5)));
  const signs = page.signs.slice(from, from + SHOWN);
  const after = page.signs.length - from - signs.length;
  const bx = x + 300;
  const bw = w - 300;
  const top = y + 74;
  const rh = 84;
  const done = trail.length - 1 + (found ? 1 : 0);
  return (
    <>
      <Write x={x} y={y + 8} size={34} color={C.gray} at={-9}>your way</Write>
      {trail.map((v, i) => (
        <G key={v.page.blk}>
          <Box x={x} y={y + 40 + i * 170} w={230} h={104} at={i === trail.length - 1 ? 0 : -9} color={i < done ? C.green : C.lemon} seed={i + 3} />
          <Write x={x + 115} y={y + 86 + i * 170} size={34} weight={650} anchor="middle" at={i === trail.length - 1 ? 0.1 : -9} color={i < done ? C.green : C.lemon}>{`page ${v.page.blk}`}</Write>
          <Write x={x + 115} y={y + 124 + i * 170} size={27} anchor="middle" at={i === trail.length - 1 ? 0.2 : -9} color={C.gray}>{nameOf(v.page.level, i)}</Write>
          {i > 0 ? <Arrow from={[x + 115, y + 40 + i * 170 - 62]} to={[x + 115, y + 40 + i * 170 - 8]} color={C.green} at={-9} head={12} /> : null}
        </G>
      ))}
      {found ? (
        <G>
          <Arrow from={[x + 115, y + 40 + trail.length * 170 - 62]} to={[x + 115, y + 40 + trail.length * 170 - 8]} color={C.green} at={0} head={12} />
          <Box x={x} y={y + 40 + trail.length * 170} w={230} h={104} at={0.2} color={C.green} />
          <Write x={x + 115} y={y + 86 + trail.length * 170} size={34} weight={650} anchor="middle" color={C.green} at={0.4}>the row</Write>
          <Write x={x + 115} y={y + 124 + trail.length * 170} size={27} anchor="middle" color={C.gray} at={0.5}>in the table</Write>
        </G>
      ) : null}

      <Write x={bx} y={y + 8} size={38} weight={650} at={0}>{page.level === 0 ? `page ${page.blk}: a leaf, with ${n(page.signs.length)} entries` : `page ${page.blk}: ${n(page.signs.length)} signposts`}</Write>
      <Write x={bx} y={y + 52} size={28} color={C.gray} at={0.1}>{from > 0 ? `${n(from)} more above these` : page.level === 0 ? "every id, with the address of its row" : "each one says: from this number on, go to that page"}</Write>
      {signs.map((s, k) => {
        const i = from + k;
        const start = s.from ?? low;
        const picked = !!found && i === right;
        const color = wrong?.i === i ? C.red : picked ? C.green : page.level === 0 ? C.bone : C.blue;
        const yy = top + k * rh;
        const left = page.level === 0 ? n(s.from ?? 0) : start === null ? "from the start" : `from ${n(start)} on`;
        const goes = page.level === 0 ? `page ${n(s.blk)}, slot ${s.slot}` : `go to page ${n(s.blk)}`;
        return (
          <g
            key={`${page.blk}-${i}`}
            role="button"
            tabIndex={found ? -1 : 0}
            className="ink-sign"
            aria-label={`${left}: ${goes}`}
            onClick={() => walk.choose(i)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); walk.choose(i); } }}
          >
            <rect x={bx} y={yy} width={bw} height={rh - 14} rx={10} fill="#000" />
            <Box x={bx} y={yy} w={bw} h={rh - 14} r={10} at={0.15 + k * 0.07} color={color} seed={i + 1} />
            <Write x={bx + 28} y={yy + 48} size={38} at={0.25 + k * 0.07} color={color}>{left}</Write>
            <Write x={bx + bw - 28} y={yy + 48} size={34} anchor="end" at={0.35 + k * 0.07} color={color === C.blue || color === C.bone ? C.gray : color}>{goes}</Write>
          </g>
        );
      })}
      {after > 0 ? <Write x={bx} y={top + signs.length * rh + 26} size={28} color={C.gray} at={0.8}>{`and ${n(after)} more below`}</Write> : null}
    </>
  );
}

export function WalkPanel({ walk }: { walk: WalkState }) {
  const { key, trail, wrong, found, error } = walk;
  const [text, setText] = useState("");
  const go = (k: number) => { setText(""); walk.start(Math.min(TOP, Math.max(1, Math.round(k)))); };
  const here = trail.at(-1);
  return (
    <>
      <p>You're looking for <b className="ink-lemon">{`number ${n(key)}`}</b>. {found || !here ? "" : here.page.level === 0 ? "You're on a leaf now. Click on your number." : "Click on the sign that you want to follow."}</p>
      <div aria-live="polite" className="ink-said">
        {error ? <p className="ink-red">{error}</p> : null}
        {wrong ? <p className="ink-orange">{wrong.why}</p> : null}
        {!wrong && !found && trail.length > 1 ? <p className="ink-green">{here?.page.level === 0 ? "Right. This page is a leaf: no more signs." : "Right. And here are more signs."}</p> : null}
        {found ? (
          <>
            <p className="ink-found">{`Found: ${String(found.name)}, city ${String(found.city)}`}</p>
            <p>{`You read ${trail.length} pages of the index, and 1 page of the table. The table has 1,274 pages. You didn't need the others.`}</p>
          </>
        ) : null}
      </div>
      <form className="!flex-row flex-wrap !items-center" onSubmit={(e) => { e.preventDefault(); if (Number(text)) go(Number(text)); }}>
        <input className="ink-code ink-number" inputMode="numeric" aria-label="Another number from 1 to 200,000" placeholder="1 to 200000" value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, ""))} />
        <button type="submit" className="ink-chip" disabled={!Number(text)}>look for this one</button>
        <button type="button" className="ink-chip" onClick={() => go(1 + Math.random() * (TOP - 1))}>surprise me</button>
      </form>
    </>
  );
}
