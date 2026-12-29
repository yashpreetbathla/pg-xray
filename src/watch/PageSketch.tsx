import { Arrow, Box, C, G, Stroke, Write, easeInOut, lerp, prog, useT } from "./ink";
import type { EntryV, PageV } from "./page";

type Cues = { row: number; xmax: number; next: number; settle: number };

type Props = {
  x: number;
  y: number;
  w: number;
  h: number;
  from: PageV;
  /** where the page is going; `cue` says when each part of the change happens */
  to?: PageV;
  cue?: Cues;
  field?: "score" | "email";
  /** drawing-in: the outline, then each row (and its slot) from the bottom */
  frameAt?: number;
  slotsAt?: number;
  rowAt?: (i: number) => number;
  /** when the hidden numbers xmin / xmax show up; null keeps them hidden */
  xminAt?: number | null;
  xmaxAt?: number | null;
  /** lines from a slot to its row */
  point?: { slot: number; at: number; out?: number }[];
  freeAt?: number;
  title?: string;
};

const MAX = 14;

/** A heap page, drawn by hand from a real one: slots on top, rows packed in from the bottom. */
export function PageSketch({ x, y, w, h, from, to, cue, field = "score", frameAt = -9, slotsAt, rowAt, xminAt = -9, xmaxAt = xminAt, point = [], freeAt, title = "page 0" }: Props) {
  const t = useT();
  const end = to ?? from;
  const c = cue ?? { row: -9, xmax: -9, next: -9, settle: -9 };
  const settle = to ? easeInOut(prog(t, c.settle, 0.9)) : 1;

  const count = Math.min(MAX, Math.max(from.rows.length, end.rows.length));
  const gap = h < 500 ? 5 : 8;
  const tight = h < 500; // sharing the canvas with indexes or notes: rows matter more than air
  const top = tight ? 84 : 108;
  const rh = Math.min(66, (h - top - (tight ? 18 : 56)) / Math.max(count, 5) - gap);
  const fs = rh * (tight ? 0.66 : 0.54);
  const place = (rows: PageV["rows"]) => new Map(rows.slice(0, MAX).map((r, i) => [r.slot, y + h - 12 - (i + 1) * (rh + gap)]));
  const fromY = place(from.rows);
  const toY = place(end.rows);
  const gutter = 86;
  const rx = x + gutter;
  const rw = w - gutter - 24;

  const slots = Math.min(MAX, Math.max(from.slots.length, end.slots.length));
  const pitch = Math.min(78, (w - 40) / Math.max(slots, 1));
  const sw = pitch - 12;
  const sh = Math.min(54, sw);
  const slotX = (n: number) => x + 22 + (n - 1) * pitch;
  const slotY = y + (tight ? 14 : 22);

  const ids = [...new Set([...from.rows, ...end.rows].map((r) => r.slot))].filter((s) => fromY.has(s) || toY.has(s));
  const yOf = (s: number) => {
    const a = fromY.get(s);
    const b = toY.get(s);
    return a !== undefined && b !== undefined ? lerp(a, b, settle) : (a ?? b)!;
  };
  const topRow = Math.min(...ids.map(yOf), y + h);

  return (
    <G>
      <Box x={x} y={y} w={w} h={h} at={frameAt} color={C.gray} />
      <Write x={x + w - 8} y={y - 16} size={28} color={C.gray} anchor="end" at={frameAt + 0.4}>{`${title}${end.others > 0 ? ` (and ${end.others} more)` : ""}`}</Write>

      {Array.from({ length: slots }, (_, i) => {
        const n = i + 1;
        const a = from.slots[i];
        const b = end.slots[i];
        const born = !a && b ? c.row : slotsAt !== undefined ? slotsAt + i * 0.12 : rowAt ? rowAt(i) : frameAt + 0.3;
        const now = !a || (to && t >= c.settle) ? b : a;
        const color = now?.kind === "redirect" ? C.orange : now?.kind === "unused" || now?.kind === "dead" ? "#55554E" : !a ? C.lemon : C.bone;
        const text = now?.kind === "redirect" ? `→${now.to}` : now?.kind === "unused" ? "" : String(n);
        return (
          <G key={n}>
            <Box x={slotX(n)} y={slotY} w={sw} h={sh} r={8} at={born} dur={0.5} color={color} seed={n} />
            <Write x={slotX(n) + sw / 2} y={slotY + sh * 0.68} size={sh * (text.length > 2 ? 0.42 : 0.54)} anchor="middle" at={born + 0.2} color={color}>{text || " "}</Write>
          </G>
        );
      })}

      {freeAt !== undefined ? <Write x={x + w / 2} y={(slotY + sh + topRow) / 2 + 12} size={34} anchor="middle" color={C.gray} at={freeAt}>free space</Write> : null}

      {ids.map((slot) => {
        const a = from.rows.find((r) => r.slot === slot);
        const b = end.rows.find((r) => r.slot === slot);
        const r = a ?? b!;
        const i = from.rows.findIndex((q) => q.slot === slot);
        const born = a ? (rowAt ? rowAt(i) : frameAt + 0.3) : c.row;
        const gone = a && !b ? c.row : undefined;
        const stamped = !!a && !!b && a.xmax !== b.xmax;
        const xmax = stamped && t >= c.xmax ? b.xmax : r.xmax;
        const frozen = !!(b && t >= c.xmax ? b : r).frozen;
        const dies = !!b?.dead && !a?.dead;
        const color = !a ? C.lemon : C.bone;
        const ry = yOf(slot);
        const base = ry + rh / 2 + fs * 0.35;
        const xAt = (hidden: number | null) => (hidden === null ? Infinity : Math.max(hidden, born + 0.35));
        return (
          <G key={slot} out={gone} o={dies ? [[c.next + 0.6, 0.5]] : r.dead ? [[-9, 0.5]] : []}>
            <Box x={rx} y={ry} w={rw} h={rh} r={9} at={born} color={color} seed={slot * 3} />
            <Write x={rx + 20} y={base} size={fs} at={born + 0.2} color={color}>{r.name}</Write>
            <Write x={rx + rw * 0.23} y={base} size={field === "email" ? fs * 0.82 : fs} at={born + 0.3} color={color}>{field === "email" ? r.email : r.score}</Write>
            <Write x={rx + rw * 0.55} y={base} size={fs * 0.8} at={frozen && !a?.frozen ? c.xmax : xAt(xminAt)} key={String(frozen)} color={frozen ? C.blue : !a ? C.lemon : C.gray}>{frozen ? "frozen" : `xmin ${r.xmin}`}</Write>
            <Write key={xmax} x={rx + rw * 0.78} y={base} size={fs * 0.8} at={stamped && t >= c.xmax ? c.xmax : xAt(xmaxAt)} color={xmax !== "0" ? C.orange : C.gray}>{`xmax ${xmax}`}</Write>
            {dies || r.dead ? <Stroke d={`M ${rx + 12} ${ry + rh * 0.56} Q ${rx + rw * 0.2} ${ry + rh * 0.4} ${rx + rw * 0.45} ${ry + rh * 0.54}`} color={C.red} w={3.4} at={dies ? c.next + 0.5 : -9} dur={0.4} /> : null}
          </G>
        );
      })}

      {/* old copy → new copy, down the right-hand side */}
      {end.rows.map((r) => {
        if (r.next === null || !toY.has(r.slot) || !toY.has(r.next)) return null;
        const fresh = from.rows.find((q) => q.slot === r.slot)?.next !== r.next;
        const y1 = yOf(r.slot) + rh / 2;
        const y2 = yOf(r.next) + rh / 2;
        const bow = 46 + Math.abs(y1 - y2) * 0.12;
        return <Arrow key={`n${r.slot}`} from={[rx + rw + 3, y1]} to={[rx + rw + 8, y2]} bend={y2 < y1 ? bow : -bow} color={C.orange} at={fresh ? c.next : -9} dur={0.6} />;
      })}

      {point.map((p) => {
        if (!fromY.has(p.slot) && !toY.has(p.slot)) return null;
        const sx = slotX(p.slot) + sw / 2;
        const sy = slotY + sh + 5;
        const gx = x + 26 + ((p.slot * 11) % 40);
        const ry = yOf(p.slot) + rh / 2;
        const d = Math.abs(sx - gx) < 40 ? `M ${sx} ${sy} C ${sx} ${sy + 60} ${gx} ${sy + 60} ${gx} ${ry - 30} Q ${gx} ${ry} ${rx - 6} ${ry}` : `M ${sx} ${sy} Q ${sx} ${sy + 26} ${sx - 26} ${sy + 26} L ${gx + 26} ${sy + 26} Q ${gx} ${sy + 26} ${gx} ${sy + 52} L ${gx} ${ry - 26} Q ${gx} ${ry} ${rx - 6} ${ry}`;
        return (
          <G key={`p${p.slot}`} out={p.out}>
            <Stroke d={d} color={C.blue} at={p.at} dur={0.7} />
            <Stroke d={`M ${rx - 20} ${ry - 10} L ${rx - 6} ${ry} L ${rx - 20} ${ry + 10}`} color={C.blue} at={p.at + 0.6} dur={0.2} />
          </G>
        );
      })}
    </G>
  );
}

/** An index, drawn as what it is: a sorted list of keys, each with the address of a row. */
export function IndexSketch({ x, y, w, h, name, from, to, cue = -9, at = -9, hi }: { x: number; y: number; w: number; h: number; name: string; from: EntryV[]; to?: EntryV[]; cue?: number; at?: number; hi?: { key: string; at: number } }) {
  const t = useT();
  const id = (e: EntryV) => `${e.key}|${e.to}`;
  const end = to ?? from;
  const all = [...new Map([...from, ...end].map((e) => [id(e), e])).values()].slice(0, 40);
  const n = Math.max(from.length, end.length, 5);
  const shown = Math.min(n, 9);
  const rh = Math.min(58, (h - 84) / shown);
  const fs = Math.min(32, rh * 0.62);
  const settle = easeInOut(prog(t, cue, 0.6));
  const fi = new Map(from.map((e, i) => [id(e), i]));
  const ti = new Map(end.map((e, i) => [id(e), i]));
  return (
    <G>
      <Box x={x} y={y} w={w} h={h} at={at} color={C.gray} />
      <Write x={x + 22} y={y + 46} size={30} color={C.gray} at={at + 0.3}>{name}</Write>
      {all.map((e) => {
        const a = fi.get(id(e));
        const b = ti.get(id(e));
        const row = a !== undefined && b !== undefined ? lerp(a, b, settle) : (a ?? b)!;
        if (row >= shown) return null;
        const born = a === undefined ? cue + 0.3 : at + 0.4 + a * 0.12;
        const lit = hi && hi.key === e.key && t >= hi.at;
        const color = a === undefined || lit ? C.lemon : C.bone;
        const yy = y + 66 + (row + 0.68) * rh;
        return (
          <G key={id(e)} out={b === undefined ? cue : undefined} o={hi && hi.key !== e.key ? [[hi.at, 0.35]] : []}>
            <Write x={x + 22} y={yy} size={fs} color={color} at={born}>{e.key}</Write>
            <Write x={x + w - 22} y={yy} size={fs} color={a === undefined ? C.lemon : C.blue} anchor="end" at={born + 0.15}>{e.to}</Write>
          </G>
        );
      })}
      {n > shown ? <Write x={x + w / 2} y={y + h - 8} size={24} color={C.gray} anchor="middle" at={at}>{`and ${n - shown} more`}</Write> : null}
    </G>
  );
}
