import { Arrow, Box, C, G, Label, Stroke, Write, measure } from "./ink";
import { rowsOf, type PlanNode, type TreePath } from "./probe";

const PLAIN: Record<string, string> = {
  "Seq Scan": "read the whole table",
  "Index Scan": "jump through the index",
  "Index Only Scan": "read only the index",
  "Bitmap Heap Scan": "read the marked pages",
  "Bitmap Index Scan": "mark pages with the index",
  "Nested Loop": "for each row, look it up",
  "Hash Join": "match with a hash table",
  Hash: "build the hash table",
  "Merge Join": "walk two sorted lists",
  Sort: "sort",
  "Incremental Sort": "sort in small steps",
  Aggregate: "add it up",
  Limit: "stop early",
  Memoize: "remember answers",
  Materialize: "keep a copy",
  "Function Scan": "call a function",
  Result: "just answer",
};
export const n = (x: number) => Math.round(x).toLocaleString("en-US");
const leaves = (p: PlanNode): number => (p.Plans?.length ? p.Plans.reduce((s, c) => s + leaves(c), 0) : 1);
export const depth = (p: PlanNode): number => 1 + Math.max(0, ...(p.Plans ?? []).map(depth));

/** A query plan: every box is one step, rows flow up. Drawn from EXPLAIN's own JSON. */
export function PlanSketch({ plan, x, y, w, at, rowsAt = at, gap = 62 }: { plan: PlanNode; x: number; y: number; w: number; at: number; rowsAt?: number; gap?: number }) {
  const bw = Math.min(520, w / leaves(plan) - 24);
  const f = Math.min(1, bw / 440);
  const bh = 142 * Math.max(0.78, f);
  const out: React.ReactNode[] = [];
  const deep = depth(plan);
  const walk = (p: PlanNode, left: number, level: number, id: string, parent?: [number, number]) => {
    const width = (leaves(p) / leaves(plan)) * w;
    const cx = left + width / 2;
    const top = y + level * (bh + gap);
    // Postgres starts at the bottom, so that is what gets drawn first
    const born = at + (deep - 1 - level) * 0.5;
    const guess = p["Plan Rows"];
    const real = rowsOf(p);
    const off = Math.max(guess, 1) / Math.max(real, 1);
    const wrong = Math.max(guess, real) > 50 && (off > 3 || off < 0.34);
    const on = p["Relation Name"] ?? p["Index Name"];
    const batches = p["Hash Batches"] ?? 1;
    const counts = `guess ${n(guess)}, real ${n(real)} rows`;
    const fit = (text: string, size: number, weight = 500) => Math.min(size, (size * (bw - 26)) / measure(text, size, weight));
    out.push(
      <G key={id}>
        <Box x={cx - bw / 2} y={top} w={bw} h={bh} at={born} color={p["Node Type"] === "Seq Scan" ? C.orange : /Index/.test(p["Node Type"]) ? C.green : C.bone} />
        <Write x={cx} y={top + 48 * f} size={fit(PLAIN[p["Node Type"]] ?? p["Node Type"], 34 * f, 650)} weight={650} anchor="middle" at={born + 0.2}>{PLAIN[p["Node Type"]] ?? p["Node Type"].toLowerCase()}</Write>
        <Write x={cx} y={top + 84 * f} size={25 * f} color={C.gray} anchor="middle" at={born + 0.35}>{`${p["Node Type"]}${on ? ` · ${on}` : ""}${batches > 1 ? ` · ${batches} parts, on disk` : ""}`}</Write>
        <Write x={cx} y={top + 121 * f} size={fit(counts, 27 * f)} color={wrong ? C.red : C.blue} anchor="middle" at={rowsAt + (deep - 1 - level) * 0.5 + 0.5}>{counts}</Write>
        {parent ? <Arrow from={[cx, top - 5]} to={[cx + (parent[0] - cx) * 0.45, parent[1] + 8]} color={C.gray} at={born + 0.4} dur={0.4} head={13} /> : null}
      </G>,
    );
    let l = left;
    (p.Plans ?? []).forEach((c, i) => {
      walk(c, l, level + 1, `${id}.${i}`, [cx, top + bh]);
      l += (leaves(c) / leaves(plan)) * w;
    });
  };
  walk(plan, x, 0, "0");
  return <>{out}</>;
}

/** Bars to compare how many pages each query touched. */
export function PageBars({ runs, x, y, w, at }: { runs: { label: string; pages: number; read?: number }[]; x: number; y: number; w: number; at: (i: number) => number }) {
  const max = Math.max(...runs.map((r) => r.pages), 60);
  return (
    <>
      {runs.map((r, i) => {
        const len = Math.max(7, (r.pages / max) * (w - 620));
        const slow = (r.read ?? 0) > 0;
        return (
          <G key={i} at={at(i)}>
            <Write x={x} y={y + 34 + i * 58} size={28} color={C.gray} at={at(i)}>{r.label}</Write>
            <rect x={x + 330} y={y + 6 + i * 58} width={len} height={38} rx={6} fill={slow ? C.orange : r.pages > 100 ? C.blue : C.green} />
            <Write x={x + 346 + len} y={y + 36 + i * 58} size={30} at={at(i) + 0.3}>{`${n(r.pages)} pages${slow ? " from outside" : ""}`}</Write>
          </G>
        );
      })}
    </>
  );
}

/** The way down a B-tree, page by page, and then to the row. */
export function TreeSketch({ path, x, y, w, stepAt, gap = 198 }: { path: TreePath; x: number; y: number; w: number; stepAt: (i: number) => number; gap?: number }) {
  const names = ["root", "middle", "leaf"];
  const place = (pages: number) => (pages === 1 ? 0.5 : Math.min(0.92, Math.max(0.08, path.key / path.top)) * 0.84 + 0.08);
  const rows = [
    ...path.steps.map((s, i) => ({ title: `page ${s.blk}`, sub: s.level === 0 ? `${n(s.low ?? 0)} to ${n((s.high ?? path.top + 1) - 1)}` : `${n(s.entries)} signposts`, pages: s.pages, name: names[Math.min(i, 2)], heap: false })),
    path.heap ? { title: `page ${path.heap.blk}, slot ${path.heap.slot}`, sub: "the row", pages: path.heap.pages, name: "table", heap: true } : { title: "not in the leaf", sub: "so it doesn't exist", pages: 1, name: "", heap: false },
  ];
  const bw = 400;
  const bh = 112;
  const cx = rows.map((r) => x + 150 + (w - 330) * place(r.pages));
  return (
    <>
      {rows.map((r, i) => {
        const t = stepAt(i);
        const top = y + i * gap;
        const color = r.heap ? C.lemon : i === rows.length - 1 ? C.red : C.bone;
        // a few neighbours on each side, to show what is skipped
        const others = r.pages > 1 ? Array.from({ length: Math.min(12, r.pages) }, (_, k) => x + 150 + (w - 330) * (k / Math.max(1, Math.min(12, r.pages) - 1))).filter((ox) => Math.abs(ox - cx[i]) > bw / 2 + 40) : [];
        return (
          <G key={i}>
            <G at={t}>
              {others.map((ox) => <Box key={ox} x={ox - 26} y={top + 26} w={52} h={60} r={7} at={t} dur={0.3} color="#4A4A44" />)}
            </G>
            <Box x={cx[i] - bw / 2} y={top} w={bw} h={bh} at={t + 0.15} color={color} fill="#000" />
            <Write x={cx[i]} y={top + 48} size={34} weight={650} anchor="middle" color={color} at={t + 0.35}>{r.title}</Write>
            <Write x={cx[i]} y={top + 88} size={27} anchor="middle" color={C.gray} at={t + 0.5}>{r.sub}</Write>
            {r.name ? <Write x={x + w} y={top + 48} size={30} anchor="end" color={C.gray} at={t + 0.3}>{r.name}</Write> : null}
            {r.name ? <Write x={x + w} y={top + 86} size={26} anchor="end" color="#6E6D65" at={t + 0.4}>{r.pages === 1 ? "1 page" : `1 of ${n(r.pages)}`}</Write> : null}
            {i > 0 ? <Arrow from={[cx[i - 1], y + (i - 1) * gap + bh + 5]} to={[cx[i], top - 6]} color={C.lemon} at={t - 0.25} dur={0.45} /> : null}
          </G>
        );
      })}
    </>
  );
}

export type DuoStep = { who: "a" | "b"; sql: string; state: "ok" | "waiting" | "error"; out: string; late?: { after: number; state: "ok" | "error"; out: string } };

const wrap = (s: string, fits: (line: string) => boolean) => {
  const lines: string[] = [];
  for (const word of s.replace(/\n/g, " ").split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
};
const said = (state: string, out: string) => (state === "error" ? out.replace(/^.*ERROR:\s*/, "") : out || "done");

/** Two people on one database, in the order things really happened. Recorded by studio/duo.mjs. */
export function DuoSketch({ steps, shown, names, x, y, w, at, h = 800 }: { steps: DuoStep[]; shown: number; names: [string, string]; x: number; y: number; w: number; h?: number; at: (i: number) => number }) {
  const cw = w / 2 - 24;
  const blocks = steps.map((s) => {
    const sql = wrap(s.sql, (l) => measure(l, 23, 500, true) < cw - 40);
    const last = s.late ?? s;
    const out = said(last.state, last.out).split("\n").flatMap((part) => wrap(part, (l) => measure(l, 29) < cw - 40)).slice(0, 12);
    return { s, sql, out, h: 26 + sql.length * 30 + Math.max(1, out.length) * 34 };
  });
  const total = blocks.reduce((a, b) => a + b.h + 12, 0);
  const k = Math.min(1, h / total);
  let top = 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      {names.map((name, i) => (
        <G key={name}>
          <Write x={i * (cw + 48) + cw / 2} y={0} size={40} weight={650} anchor="middle" color={i ? C.blue : C.lemon} at={at(0) - 0.4}>{name}</Write>
          <Stroke d={`M ${i * (cw + 48) + 20} 22 Q ${i * (cw + 48) + cw / 2} 17 ${i * (cw + 48) + cw - 20} 23`} color="#4A4A44" at={at(0) - 0.4} />
        </G>
      ))}
      <g transform={`translate(0 46) scale(${k})`} style={{ transformOrigin: "0 0" }}>
        {blocks.map(({ s, sql, out, h: bh }, i) => {
          const y0 = top;
          top += bh + 12;
          if (i >= shown) return null;
          const left = (s.who === "a" ? 0 : cw + 48) / k;
          const width = cw / k;
          const t = at(i);
          const freed = s.late && s.late.after < shown;
          const lateAt = freed ? at(s.late!.after) + 0.7 : 0;
          const state = freed ? s.late!.state : s.state;
          return (
            <g key={i} transform={`translate(${left} ${y0})`}>
              <Box x={0} y={0} w={width} h={bh} r={10} at={t} dur={0.5} color={state === "error" ? C.red : state === "waiting" ? C.orange : s.who === "a" ? C.lemon : C.blue} seed={i + 2} />
              {sql.map((l, j) => <Write key={j} x={20} y={34 + j * 30} size={23} mono at={t + 0.15 + j * 0.2}>{l}</Write>)}
              {s.state === "waiting" ? <G at={t + 0.6} out={freed ? lateAt - 0.2 : undefined}><Write x={20} y={34 + sql.length * 30 + 4} size={29} color={C.orange} at={t + 0.6}>waiting…</Write></G> : null}
              {s.state !== "waiting" || freed ? out.map((l, j) => <Write key={`o${j}`} x={20} y={34 + sql.length * 30 + 4 + j * 34} size={29} color={state === "error" ? C.red : s.late || !(s.out || "") ? C.green : C.bone} at={(freed ? lateAt : t + 0.6) + j * 0.3}>{l}</Write>) : null}
            </g>
          );
        })}
      </g>
    </g>
  );
}

/** Words in a row with arrows between them. */
export function Chain({ words, x = 960, y, h = 120, at, color = C.bone, size = 42, gap = 90 }: { words: string[]; x?: number; y: number; h?: number; size?: number; gap?: number; color?: string; at: (i: number) => number }) {
  const ws = words.map((t) => measure(t, size) + 70);
  let left = x - (ws.reduce((a, b) => a + b, 0) + gap * (words.length - 1)) / 2;
  return (
    <>
      {words.map((t, i) => {
        const l = left;
        left += ws[i] + gap;
        return (
          <G key={t}>
            <Label x={l} y={y} w={ws[i]} h={h} size={size} at={at(i)} color={color}>{t}</Label>
            {i < words.length - 1 ? <Arrow from={[l + ws[i] + 10, y + h / 2]} to={[l + ws[i] + gap - 10, y + h / 2]} color={C.gray} at={at(i + 1) - 0.25} dur={0.35} /> : null}
          </G>
        );
      })}
    </>
  );
}
