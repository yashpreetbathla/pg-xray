import { createContext, useContext, useId, useMemo, type ReactNode } from "react";

/**
 * Hand-drawn primitives. Everything is a pure function of the time in <Time>, so the film can
 * be scrubbed, paused and exported frame by frame. Coordinates are a 1920 × 1080 canvas.
 */
export const Time = createContext(0);
export const useT = () => useContext(Time);

export const C = {
  bone: "#ECEAE0",
  lemon: "#F2F29A",
  green: "#7EDEAE",
  blue: "#78C0FC",
  red: "#F66C60",
  orange: "#FBB062",
  purple: "#B79CF8",
  gray: "#98968C",
};

export const HAND = '"Shantell Sans Variable", "Comic Sans MS", cursive';
export const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 over `dur` seconds from `at` */
export const prog = (t: number, at: number, dur: number) => (reduce ? (t >= at ? 1 : 0) : clamp((t - at) / dur));
export const easeOut = (p: number) => 1 - (1 - p) ** 3;
export const easeInOut = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const rng = (seed: number) => {
  let a = Math.floor(seed * 1000) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
};

const widths = new Map<string, number>();
let pen: CanvasRenderingContext2D | null = null;
export function measure(text: string, size: number, weight = 500, mono = false) {
  const key = `${text}|${size}|${weight}|${mono}`;
  const known = widths.get(key);
  if (known !== undefined) return known;
  pen ??= document.createElement("canvas").getContext("2d")!;
  pen.font = `${weight} ${size}px ${mono ? MONO : HAND}`;
  const w = pen.measureText(text).width;
  widths.set(key, w);
  return w;
}

/** A group that fades in and out, and can be dimmed while attention is elsewhere. */
export function G({ at = -9, out, o = [], x = 0, y = 0, children }: { at?: number; out?: number; o?: [time: number, opacity: number][]; x?: number; y?: number; children: ReactNode }) {
  const t = useT();
  let level = 1;
  for (const [when, to] of o) level = lerp(level, to, easeInOut(prog(t, when, 0.4)));
  const opacity = level * prog(t, at, 0.25) * (out === undefined ? 1 : 1 - prog(t, out, 0.3));
  if (opacity <= 0) return null;
  return <g opacity={opacity} transform={x || y ? `translate(${x} ${y})` : undefined}>{children}</g>;
}

/** Moves its children along keyframes. */
export function Move({ k, children }: { k: [time: number, x: number, y: number][]; children: ReactNode }) {
  const t = useT();
  let [, x, y] = k[0];
  for (let i = 1; i < k.length; i++) {
    const p = easeInOut(prog(t, k[i - 1][0], k[i][0] - k[i - 1][0]));
    x = lerp(x, k[i][1], p);
    y = lerp(y, k[i][2], p);
  }
  return <g transform={`translate(${x} ${y})`}>{children}</g>;
}

type Pen = { at?: number; dur?: number; color?: string; w?: number };

export function Stroke({ d, at = -9, dur = 0.7, color = C.bone, w = 3.4 }: Pen & { d: string }) {
  const p = easeInOut(prog(useT(), at, dur));
  if (p <= 0) return null;
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" {...(p < 1 ? { pathLength: 1, strokeDasharray: `${p} 2` } : {})} />;
}

export function Box({ x, y, w, h, r = 14, fill, seed, ...pen }: Pen & { x: number; y: number; h: number; w: number; r?: number; fill?: string; seed?: number }) {
  const s = seed ?? w * 7.13 + h * 3.71 + (x % 97) + (y % 89);
  const sides = useMemo(() => {
    const R = rng(s);
    const j = (a: number) => (R() - 0.5) * 2 * a;
    // two passes, like going over a line twice: that is what makes it look drawn
    return [0, 1].flatMap(() => [
      `M ${r + j(3)} ${j(1.4)} Q ${w / 2} ${j(3)} ${w - r} ${j(1.4)} Q ${w} 0 ${w + j(1.4)} ${r}`,
      `M ${w + j(1.4)} ${r + j(3)} Q ${w + j(3)} ${h / 2} ${w + j(1.4)} ${h - r} Q ${w} ${h} ${w - r} ${h + j(1.4)}`,
      `M ${w - r + j(3)} ${h + j(1.4)} Q ${w / 2} ${h + j(3)} ${r} ${h + j(1.4)} Q 0 ${h} ${j(1.4)} ${h - r}`,
      `M ${j(1.4)} ${h - r + j(3)} Q ${j(3)} ${h / 2} ${j(1.4)} ${r} Q 0 0 ${r} ${j(1.4)}`,
    ]);
  }, [w, h, r, s]);
  const line = 3;
  return (
    <g transform={`translate(${x} ${y})`}>
      {fill ? <rect width={w} height={h} rx={r} fill={fill} opacity={prog(useT(), pen.at ?? -9, 0.4)} /> : null}
      {sides.map((d, i) => <Stroke key={i} d={d} {...pen} w={i < 4 ? line : line * 0.6} />)}
    </g>
  );
}

export function Write({ x, y, size = 42, at = -9, dur, color = C.bone, anchor = "start", weight = 500, mono, children }: Pen & { x: number; y: number; size?: number; anchor?: "start" | "middle" | "end"; weight?: number; mono?: boolean; children: string }) {
  const id = useId();
  const p = prog(useT(), at, dur ?? Math.max(0.35, children.length / 34));
  if (p <= 0) return null;
  const width = p < 1 ? measure(children, size, weight, mono) + 6 : 0;
  const left = anchor === "start" ? x : anchor === "middle" ? x - width / 2 : x - width;
  return (
    <>
      {p < 1 ? <clipPath id={id}><rect x={left - 3} y={y - size * 1.1} width={width * p + 3} height={size * 1.6} /></clipPath> : null}
      <text x={x} y={y} fontSize={size} fill={color} textAnchor={anchor} fontWeight={weight} fontFamily={mono ? MONO : HAND} clipPath={p < 1 ? `url(#${id})` : undefined} xmlSpace="preserve">{children}</text>
    </>
  );
}

/** A box with a word in it, the workhorse of the style. */
export function Label({ x, y, w, h, size = 42, at = -9, color = C.bone, mono, fill, children }: { x: number; y: number; w: number; h: number; size?: number; at?: number; color?: string; mono?: boolean; fill?: string; children: string }) {
  return (
    <>
      <Box x={x} y={y} w={w} h={h} at={at} color={color} fill={fill} />
      <Write x={x + w / 2} y={y + h / 2 + size * 0.34} size={size} at={at + 0.3} color={color} anchor="middle" mono={mono}>{children}</Write>
    </>
  );
}

/** From one point to another; `bend` pushes the middle sideways. */
export function Arrow({ from, to, bend = 0, head = 16, ...pen }: Pen & { from: [number, number]; to: [number, number]; bend?: number; head?: number }) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const cx = (x1 + x2) / 2 - ((y2 - y1) / len) * bend;
  const cy = (y1 + y2) / 2 + ((x2 - x1) / len) * bend;
  const a = Math.atan2(y2 - cy, x2 - cx);
  const tip = (s: number) => `${x2 - head * Math.cos(a + s * 0.5)} ${y2 - head * Math.sin(a + s * 0.5)}`;
  const at = pen.at ?? -9;
  const dur = pen.dur ?? 0.55;
  return (
    <>
      <Stroke {...pen} d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`} dur={dur} />
      <Stroke {...pen} d={`M ${tip(1)} L ${x2} ${y2} L ${tip(-1)}`} at={at + dur * 0.8} dur={0.2} />
    </>
  );
}

/** A small filled tag that can travel. */
export function Chip({ k, at = -9, out, color = C.green, size = 26, children }: { k: [number, number, number][]; at?: number; out?: number; color?: string; size?: number; children: string }) {
  const w = measure(children, size, 650) + size * 1.2;
  return (
    <G at={at} out={out}>
      <Move k={k}>
        <rect x={-w / 2} y={-size * 0.85} width={w} height={size * 1.7} rx={8} fill={color} />
        <text y={size * 0.33} textAnchor="middle" fontSize={size} fontWeight={650} fontFamily={HAND} fill="#000">{children}</text>
      </Move>
    </G>
  );
}

/** The thinking pause: a ring that fills up. */
export function Ring({ x, y, r = 94, at, dur }: { x: number; y: number; r?: number; at: number; dur: number }) {
  const t = useT();
  const len = 2 * Math.PI * r;
  const p = clamp((t - at) / dur);
  return (
    <G at={at} out={at + dur}>
      <circle cx={x} cy={y} r={r} fill="none" stroke="#3A3A34" strokeWidth={7} />
      <circle cx={x} cy={y} r={r} fill="none" stroke={C.lemon} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${len * p} ${len}`} transform={`rotate(-90 ${x} ${y})`} />
      <Write x={x} y={y + r + 62} size={38} color={C.gray} anchor="middle" at={at}>your turn</Write>
    </G>
  );
}

type Hair = "bun" | "long" | "short" | "glasses";
type Mood = "flat" | "smile" | "sad";

export function Person({ x, y, s = 1, hair = "short", mood = "flat", at = -9, label, color = C.bone }: { x: number; y: number; s?: number; hair?: Hair; mood?: Mood; at?: number; label?: string; color?: string }) {
  const p = { at, dur: 0.9, color, w: 3.6 / Math.max(0.7, s) };
  const mouth = { flat: "M -18 34 L 18 34", smile: "M -20 28 Q 0 50 20 28", sad: "M -20 42 Q 0 24 20 42" }[mood];
  return (
    <G>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <Stroke {...p} d="M -58 -58 A 82 82 0 0 1 82 0" />
        <Stroke {...p} d="M 82 0 A 82 82 0 0 1 -30 76" />
        <Stroke {...p} d="M -30 76 A 82 82 0 0 1 -58 -58" />
        <Stroke {...p} d="M -44 90 C -110 100 -142 150 -144 228" />
        <Stroke {...p} d="M 44 90 C 110 100 142 150 144 228" />
        {hair === "bun" ? <><Stroke {...p} d="M 0 -84 A 27 27 0 1 1 1 -84" /><Stroke {...p} d="M -80 -20 Q 0 -86 80 -20" /></> : null}
        {hair === "long" ? <><Stroke {...p} d="M -80 90 C -112 20 -108 -98 0 -100 C 108 -98 112 20 80 90" /><Stroke {...p} d="M -74 -30 Q -10 -40 24 -78 Q 40 -44 76 -30" /></> : null}
        {hair === "short" ? <Stroke {...p} d="M -80 -16 Q -60 -56 -16 -50 Q 30 -44 80 -20" /> : null}
        {hair === "glasses" ? (
          <>
            <Stroke {...p} d="M -80 -24 Q 0 -52 80 -24" />
            <Stroke {...p} d="M -10 -2 A 21 21 0 1 1 -10 -3" />
            <Stroke {...p} d="M 52 -2 A 21 21 0 1 1 52 -3" />
            <Stroke {...p} d="M -10 -4 Q 0 -10 10 -4" />
          </>
        ) : null}
        <G at={at + 0.5}>
          <ellipse cx={-31} cy={-3} rx={6} ry={9} fill={color} />
          <ellipse cx={31} cy={-3} rx={6} ry={9} fill={color} />
        </G>
        <Stroke {...p} at={at + 0.5} dur={0.3} d={mouth} />
      </g>
      {label ? <Write x={x} y={y + 228 * s + 50} size={34} color={C.gray} anchor="middle" at={at + 0.6}>{label}</Write> : null}
    </G>
  );
}

export function Title({ at = -9, y = 200, children }: { at?: number; y?: number; children: string }) {
  return <Write x={960} y={y} size={68} weight={700} anchor="middle" at={at}>{children}</Write>;
}

/** The line at the bottom that sums a scene up. */
export function Punch({ at, y = 985, size = 56, color = C.lemon, children }: { at: number; y?: number; size?: number; color?: string; children: string }) {
  return <Write x={960} y={y} size={size} weight={650} color={color} anchor="middle" at={at}>{children}</Write>;
}
