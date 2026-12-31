import { Box, C, G, Write, measure } from "./ink";

type Line = { code: string; plain: string; deep: number; head?: boolean };
const n = (x: string | number) => Math.round(Number(x)).toLocaleString("en-US");
const many = (x: string | number, one: string) => `${n(x)} ${one}${Math.round(Number(x)) === 1 ? "" : "s"}`;

const STEPS: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^(?:Parallel )?Seq Scan on (\w+)/, (m) => `read the whole table ${m[1]}, page after page`],
  [/^Index Scan (?:Backward )?using (\w+) on (\w+)/, (m) => `go down the tree ${m[1]}, then to the row in ${m[2]}`],
  [/^Index Only Scan (?:Backward )?using (\w+)/, (m) => `everything it needs is in the index ${m[1]}`],
  [/^Bitmap Heap Scan on (\w+)/, (m) => `read only the marked pages of ${m[1]}`],
  [/^Bitmap Index Scan on (\w+)/, (m) => `mark the right pages, with the index ${m[1]}`],
  [/^Nested Loop/, () => "for every row on one side, look on the other"],
  [/^Hash (?:\w+ )?Join/, () => "find the partners with a hash table"],
  [/^Hash\b/, () => "build the hash table"],
  [/^Merge (?:\w+ )?Join/, () => "walk along two sorted lists"],
  [/^(?:Incremental )?Sort/, () => "put them in order"],
  [/^(?:\w+ )?(?:Group)?Aggregate/, () => "count, or add up"],
  [/^Limit/, () => "stop when there are enough rows"],
  [/^Result/, () => "just answer, without a table"],
  [/^(Insert|Update|Delete|Merge) on (\w+)/, (m) => `${m[1].toLowerCase()} rows in ${m[2]}`],
];
const DETAILS: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^Index Cond: \((.*)\)$/, () => "this is what it looks for in the tree"],
  [/^Recheck Cond/, () => "look again, to be sure"],
  [/^Hash Cond|^Merge Cond/, () => "this is how partners find each other"],
  [/^(?:Join )?Filter/, () => "it checks this for every row"],
  [/^Rows Removed by .*: ([\d.]+)/, (m) => `${many(m[1], "row")} didn't fit`],
  [/^Heap Fetches: (\d+)/, (m) => `it had to look into the table ${many(m[1], "time")}`],
  [/^Index Searches: (\d+)/, (m) => `it went down the tree ${many(m[1], "time")}`],
  [/^Heap Blocks/, () => "how many marked pages it read"],
  [/^Buckets: \d+.*Batches: (\d+).*Memory Usage: (\d+)kB/, (m) => `the hash table: ${many(m[1], "part")}, ${n(m[2])} kilobytes`],
  [/^Sort Key/, () => "this is what it sorts by"],
  [/^Sort Method/, () => "how it sorted, and how much space that took"],
  [/^Execution Time: ([\d.]+)/, (m) => `${m[1]} milliseconds to do it`],
  [/^Buffers: (.*)/, (m) => {
    const hit = /shared hit=(\d+)/.exec(m[1])?.[1];
    const read = /read=(\d+)/.exec(m[1])?.[1];
    return [hit && `${many(hit, "page")} from memory`, read && `${n(read)} from outside`].filter(Boolean).join(", ") || "pages";
  }],
];

/** Cuts the answer of EXPLAIN into its parts, and says each of them in plain English. */
export function translate(text: string[]): Line[] {
  const out: Line[] = [];
  // with three steps or more, the guess in points is left out, and so is how the plan itself was made
  const steps = text.filter((l) => /rows=[\d.]+ (width|loops)=/.test(l)).length;
  const planning = text.findIndex((l) => /^Planning/.test(l));
  for (const [i, raw] of text.entries()) {
    if (planning >= 0 && i >= planning && !/^Execution/.test(raw)) continue;
    const deep = Math.floor(raw.search(/\S/) / 2);
    const line = raw.trim().replace(/^->\s*/, "");
    const cost = /\(cost=([\d.]+)\.\.([\d.]+) rows=([\d.]+) width=(\d+)\)/.exec(line);
    const real = /\(actual (?:time=([\d.]+)\.\.([\d.]+) )?rows=([\d.]+) loops=(\d+)\)/.exec(line);
    if (cost || real || /\(never executed\)/.test(line)) {
      const head = line.split("  (")[0].split(" (actual")[0].trim();
      const step = STEPS.map(([re, say]) => { const m = re.exec(head); return m && say(m); }).find(Boolean);
      out.push({ code: head, plain: step ?? "one step", deep, head: true });
      if (cost && !(real && steps > 2)) out.push({ code: cost[0], plain: `${n(cost[2])} points in all. A guess: ${many(cost[3], "row")}, ${cost[4]} bytes each`, deep });
      if (real) out.push({ code: real[0], plain: `really: ${many(real[3], "row")}${real[2] ? ` in ${real[2]} milliseconds` : ""}${real[4] === "1" ? "" : `, ${n(real[4])} times`}`, deep });
      if (/never executed/.test(line)) out.push({ code: "(never executed)", plain: "this step wasn't needed", deep });
      continue;
    }
    const said = DETAILS.map(([re, say]) => { const m = re.exec(line); return m && say(m); }).find(Boolean);
    out.push({ code: line, plain: said ?? "a detail that you can skip for now", deep });
  }
  return out;
}

/** The real text of a plan, with a translation under every line. */
export function ExplainSketch({ text, x, y, w, h, at, stagger = 0.5 }: { text: string[]; x: number; y: number; w: number; h: number; at: number; stagger?: number }) {
  const lines = translate(text);
  const rh = Math.min(96, (h - 40) / lines.length);
  const code = Math.min(27, rh * 0.32);
  const hand = Math.min(34, rh * 0.4);
  const cut = text.some((l) => /^Planning/.test(l)) || (text.some((l) => l.includes("(actual ")) && lines.filter((l) => l.head).length > 2);
  return (
    <>
      {cut ? <Write x={x + w - 8} y={y + rh * lines.length + 46} size={26} anchor="end" color={C.gray} at={at + lines.length * stagger}>a few smaller lines are left out</Write> : null}
      <Box x={x} y={y - 34} w={w} h={rh * lines.length + 44} at={at} color="#4A4A44" />
      {lines.map((l, i) => {
        const left = x + 28 + Math.min(l.deep, 4) * 14;
        const top = y + i * rh;
        const size = Math.min(code, (code * (w - 56 - (left - x))) / Math.max(1, l.code.length * code * 0.6));
        const says = Math.min(hand, (hand * (w - 56 - (left - x))) / measure(l.plain, hand, l.head ? 650 : 500));
        return (
          <G key={i}>
            <Write x={left} y={top + code * 0.7} size={size} mono at={at + 0.2 + i * stagger} dur={0.4} color={C.gray}>{l.code}</Write>
            <Write x={left} y={top + code * 0.7 + hand * 1.12} size={says} weight={l.head ? 650 : 500} at={at + 0.4 + i * stagger} color={l.head ? C.lemon : /^really/.test(l.plain) ? C.green : C.bone}>{l.plain}</Write>
          </G>
        );
      })}
    </>
  );
}
