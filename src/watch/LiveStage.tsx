import type { RunResult, Snapshot, WalRecord } from "@shared/types";
import recordings from "@/journey/recordings.json";
import type { Journey } from "@/journey/types";
import { Box, C, G, Stroke, Write, easeOut, measure, prog, useT } from "./ink";
import { IndexSketch, PageSketch } from "./PageSketch";
import { entriesOf, pageOf } from "./page";
import { depth, DuoSketch, n, PageBars, PlanSketch, TreeSketch } from "./PlanSketch";
import { pagesOf, type Extra } from "./probe";
import { Note } from "./parts";
import { ExplainSketch } from "./ExplainSketch";
import { LevelsSketch } from "./LevelsSketch";
import type { Stop } from "./types";
import { WalkStage, type WalkState } from "./Walk";

export type Run = { sql: string; bytes: number; copied: boolean; extra: Extra };

/** What a WAL record means, in the words of the film. */
export function meaning(r: WalRecord): string {
  const k = `${r.rmgr}/${r.type}`;
  if (k.startsWith("Heap/INSERT")) return "a new row on the page";
  if (k.startsWith("Heap/HOT_UPDATE")) return "a new copy, no index touched";
  if (k.startsWith("Heap/UPDATE")) return "a new copy of the row";
  if (k.startsWith("Heap/DELETE")) return "this row is deleted";
  if (k.startsWith("Heap/LOCK")) return "this row is locked";
  if (k.startsWith("Btree/INSERT")) return "a new entry in an index";
  if (k.startsWith("Btree/")) return "an index was tidied up";
  if (k.startsWith("Transaction/COMMIT")) return "saved";
  if (k.startsWith("Transaction/ABORT")) return "doesn't count";
  if (k.startsWith("XLOG/FPI")) return "a copy of the whole page";
  if (k.startsWith("XLOG/CHECKPOINT")) return "checkpoint";
  if (k.startsWith("Heap2/PRUNE")) return "old copies tidied up";
  if (k.startsWith("Heap2/")) return "the page was tidied up";
  return "housekeeping";
}

const crash = (recordings as unknown as Journey[]).find((j) => j.id === "insert")!.crashes!;
const NONE = { slots: [], rows: [], free: 0, others: 0 };
const show = (v: unknown) => (v === null ? "null" : typeof v === "object" ? JSON.stringify(v) : String(v));
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The left side of a live stop: the same drawings as the film, fed by the viewer's own Postgres. */
export function LiveStage({ stop, before, after, result, runs, answered, narrow, extra, duo, walk }: { walk: WalkState; extra: Extra; duo: { shown: number }; stop: Stop; before: Snapshot | null; after: Snapshot | null; result: RunResult | null; runs: Run[]; answered: boolean; narrow: boolean }) {
  // Times are seconds since the last run; with nothing run yet, seconds since the stop opened.
  const from = before ? pageOf(before) : NONE;
  const to = result && after ? pageOf(after) : undefined;
  const cue = { settle: 0.1, row: 0.5, xmax: 1.3, next: 2 };
  const born = result ? -9 : 0;
  const w = narrow ? 1100 : 1020;
  const x = 80;
  const right = x + w;

  if (stop.view === "table") {
    const rows = result?.rows ?? [];
    const fields = (result?.fields ?? []).slice(0, 6);
    const cells = rows.slice(0, 9).map((r) => fields.map((f) => cut(show(r[f]), fields.length < 3 ? 38 : 24)));
    const size = fields.length > 4 ? 34 : 42;
    const widths = fields.map((f, i) => Math.max(measure(f, 34), ...cells.map((r) => measure(r[i], size))) + 46);
    const lefts = widths.map((_, i) => x + 40 + widths.slice(0, i).reduce((a, b) => a + b, 0));
    if (!result) return <Write x={x + w / 2} y={540} size={48} color={C.gray} anchor="middle" at={0.2}>the answer will be here</Write>;
    if (!fields.length) return <Write x={x + w / 2} y={540} size={48} color={C.gray} anchor="middle" at={0}>{result.ok ? `done: ${result.command?.toLowerCase() ?? ""}` : "Postgres says no"}</Write>;
    return (
      <>
        {fields.map((f, i) => <Write key={f} x={lefts[i]} y={270} size={34} color={C.gray} at={i * 0.08}>{f}</Write>)}
        <Stroke d={`M ${x + 20} 296 Q ${x + w / 2} 291 ${right} 297`} color={C.gray} at={0.1} />
        {cells.map((r, i) => r.map((v, j) => <Write key={`${i}-${j}`} x={lefts[j]} y={360 + i * 70} size={size} at={0.25 + i * 0.14 + j * 0.05} color={fields[j] === "ctid" ? C.lemon : C.bone}>{v || " "}</Write>))}
        {rows.length === 0 ? <Write x={x + w / 2} y={420} size={46} color={C.gray} anchor="middle" at={0.4}>no rows: nobody lives there</Write> : null}
        {rows.length > 9 ? <Write x={x + 40} y={1010} size={34} color={C.gray} at={1.4}>{`and ${rows.length - 9} more`}</Write> : null}
      </>
    );
  }

  if (stop.view === "page") return <PageSketch x={x} y={210} w={w - 60} h={780} from={from} to={to} cue={cue} frameAt={born} />;

  if (stop.view === "index") {
    const names = before?.indexes.map((i) => i.name) ?? [];
    return (
      <>
        <PageSketch x={x} y={165} w={w - 60} h={450} from={from} to={to} cue={cue} field="email" frameAt={born} />
        {names.map((n, i) => (
          <IndexSketch key={n} x={x + (i ? 380 : 0)} y={645} w={i ? w - 440 : 350} h={390} name={n.includes("email") ? "index on email" : "index on id"} from={entriesOf(before!.indexes[i])} to={result && after ? entriesOf(after.indexes[i]) : undefined} cue={2.8 + i * 0.7} at={born} />
        ))}
      </>
    );
  }

  if (stop.view === "wal") {
    const notes = (result?.wal.records ?? []).filter((r) => !r.background);
    return (
      <>
        <PageSketch x={x} y={165} w={w - 60} h={415} from={from} to={to} cue={{ settle: 0.1, row: 0.3, xmax: 0.6, next: 0.8 }} frameAt={born} />
        <Write x={x} y={626} size={34} color={C.gray} at={born}>the notebook</Write>
        {result && !notes.length ? <Write x={x + w / 2} y={760} size={44} color={C.gray} anchor="middle" at={0.6}>nothing changed, so no notes</Write> : null}
        {!result ? <Box x={x} y={650} w={w - 60} h={360} color="#4A4A44" at={0.2} /> : null}
        {notes.slice(0, 5).map((r, i) => {
          const m = meaning(r);
          return <Note key={i} x={x} y={650 + i * 76} w={w - 60} at={1.2 + i * 0.7} text={`${i + 1}.  ${m}`} right={`${r.rmgr} ${r.type} · ${r.recordLength} bytes`} color={m === "saved" ? C.green : r.fpiLength > 0 ? C.orange : C.bone} />;
        })}
        {notes.length > 5 ? <Write x={right - 60} y={626} size={30} color={C.gray} anchor="end" at={3}>{`and ${notes.length - 5} more`}</Write> : null}
      </>
    );
  }

  if (stop.view === "runs") {
    const list = runs.slice(-7);
    const max = Math.max(...list.map((r) => r.bytes), 3000);
    return (
      <>
        <Write x={x} y={250} size={36} color={C.gray} at={born}>bytes written to the notebook</Write>
        {list.map((r, i) => {
          const at = i === list.length - 1 ? 0.1 : -9;
          const len = Math.max(8, (r.bytes / max) * (w - 480));
          const color = r.copied ? C.orange : /^checkpoint/i.test(r.sql) ? C.green : C.blue;
          return (
            <G key={runs.length - list.length + i}>
              <Write x={x} y={352 + i * 98} size={40} at={at} color={color}>{cut(r.sql.split(/[\s;]/)[0].toLowerCase(), 12)}</Write>
              <Bar x={x + 230} y={314 + i * 98} w={len} at={at} color={color} />
              <Write x={x + 250 + len} y={352 + i * 98} size={40} at={at + 0.5} color={color}>{r.bytes.toLocaleString("en-US")}</Write>
              {r.copied && len > 380 ? <text x={x + 256} y={350 + i * 98} fontSize={32} fontWeight={650} fill="#000" fontFamily='"Shantell Sans Variable"'>with a copy of the page</text> : null}
            </G>
          );
        })}
      </>
    );
  }

  if (stop.view === "tree") {
    if (!extra.tree) return <Write x={x + w / 2} y={540} size={46} color={C.gray} anchor="middle" at={0.2}>{result ? "ask for one id, like id = 42" : "200,000 people. Which one?"}</Write>;
    return <TreeSketch path={extra.tree} x={x} y={190} w={w - 40} stepAt={(i) => 0.3 + i * 1.4} />;
  }

  if (stop.view === "walk") return <WalkStage walk={walk} x={x} y={190} w={w - 20} />;

  if (stop.view === "levels") {
    if (!extra.levels) return <LevelsSketch levels={{ pages: [1], rows: 350 }} x={x} y={230} w={w - 20} at={0.2} />;
    return <LevelsSketch levels={extra.levels} x={x} y={230} w={w - 20} at={0.1} />;
  }

  if (stop.view === "explain") {
    const text = result?.fields?.[0] === "QUERY PLAN" ? (result.rows ?? []).map((r) => String(r["QUERY PLAN"])) : null;
    if (!text) return <Write x={x + w / 2} y={540} size={46} color={C.gray} anchor="middle" at={0.2}>{result?.ok ? "put the word EXPLAIN in front" : "the plan will be here"}</Write>;
    return <ExplainSketch text={text} x={x} y={210} w={w - 20} h={830} at={0.1} />;
  }

  if (stop.view === "plan") {
    const seen = runs.filter((r) => r.extra.plan).slice(-3);
    if (!extra.plan) return <Write x={x + w / 2} y={540} size={46} color={C.gray} anchor="middle" at={0.2}>{result?.ok ? "done. Now ask again" : "the plan will be here"}</Write>;
    return (
      <>
        <PlanSketch plan={extra.plan} x={x} y={185} w={w - 40} at={0.1} gap={depth(extra.plan) > 3 ? 40 : 62} />
        {depth(extra.plan) < 4 ? <PageBars x={x} y={830} w={w - 40} runs={seen.map((r) => ({ label: planLabel(r.sql), pages: pagesOf(r.extra.plan!), read: r.extra.plan!["Shared Read Blocks"] }))} at={(i) => (i === seen.length - 1 ? 1.5 : -9)} /> : null}
      </>
    );
  }

  if (stop.view === "size") {
    const list = runs.slice(-7);
    const max = Math.max(...list.map((r) => r.extra.size?.pages ?? 0), 1000);
    return (
      <>
        <Write x={x} y={250} size={36} color={C.gray} at={born}>size of the table, in pages</Write>
        {list.map((r, i) => {
          const at = i === list.length - 1 ? 0.1 : -9;
          const size = r.extra.size ?? { pages: 0, dead: 0 };
          const len = (size.pages / max) * (w - 520);
          return (
            <G key={runs.length - list.length + i}>
              <Write x={x} y={352 + i * 98} size={36} at={at} color={C.bone}>{sizeLabel(r.sql)}</Write>
              <Bar x={x + 260} y={314 + i * 98} w={len} at={at} color={size.dead > 0 ? C.orange : C.green} />
              <Write x={x + 280 + len} y={350 + i * 98} size={34} at={at + 0.5}>{n(size.pages)}</Write>
              {size.dead > 0 ? <text x={x + 278} y={350 + i * 98} fontSize={28} fontWeight={650} fill="#000" fontFamily='"Shantell Sans Variable"'>{`${n(size.dead)} dead`}</text> : null}
            </G>
          );
        })}
      </>
    );
  }

  if (stop.view === "duo" && stop.duo) return <DuoSketch steps={stop.duo.steps} names={stop.duo.names} shown={duo.shown} x={x} y={200} w={w - 20} at={(i) => (i === duo.shown - 1 ? 0.1 : -9)} />;

  const left = crash.before.rows;
  return (
    <>
      <Write x={x + 40} y={270} size={38} color={C.gray} at={0}>the table, after the restart</Write>
      <Box x={x + 40} y={310} w={620} h={560} at={0.1} />
      {answered ? (
        <>
          {left.map((n, i) => <Write key={n} x={x + 100} y={400 + i * 84} size={50} at={0.3 + i * 0.25}>{n}</Write>)}
          {left.includes("linus") ? null : <Write x={x + 100} y={400 + left.length * 84} size={50} color={C.red} at={0.6 + left.length * 0.25}>no linus</Write>}
        </>
      ) : null}
    </>
  );
}

const planLabel = (sql: string) => {
  const one = sql.replace(/\s+/g, " ");
  const what = /work_mem = '(\w+)'/i.exec(one)?.[1] ?? /where (.*?);?$/i.exec(one)?.[1] ?? /limit \d+/i.exec(one)?.[0].toLowerCase() ?? "everybody";
  return cut(what, 21);
};
const sizeLabel = (sql: string) => cut(sql.replace(/\s+/g, " ").toLowerCase().replace(/^(vacuum full|vacuum|update|delete|insert).*/, "$1"), 14);

function Bar({ x, y, w, at, color }: { x: number; y: number; w: number; at: number; color: string }) {
  return (
    <G at={at}>
      <GrowRect x={x} y={y} w={w} at={at} color={color} />
    </G>
  );
}

function GrowRect({ x, y, w, at, color }: { x: number; y: number; w: number; at: number; color: string }) {
  return <rect x={x} y={y} width={w * easeOut(prog(useT(), at, 0.8))} height={52} rx={7} fill={color} />;
}
