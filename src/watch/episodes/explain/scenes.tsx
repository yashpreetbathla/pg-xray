import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Write, measure } from "../../ink";
import { facts } from "../../facts";
import { Meaning, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const { byName, ran } = facts.explain;
/** "Seq Scan on people  (cost=0.00..3774.00 rows=1 width=22)", cut into the four things the film talks about */
const [, what, cost, rows, width] = /^(.*?)\s+\((cost=\S+) (rows=\S+) (width=\d+)\)/.exec(byName[0])!;
const [, from, to] = /cost=([\d.]+)\.\.([\d.]+)/.exec(cost)!;

const PARTS = [
  { text: what, color: C.lemon, name: "what it does" },
  { text: `(${cost}`, color: C.orange, name: "what it costs" },
  { text: rows, color: C.blue, name: "how many rows" },
  { text: `${width})`, color: C.green, name: "how wide" },
];
const SIZE = 38;
const GAP = 26;
/** The first line of the plan; `lit` says when each part gets its color. */
const PlanLine = ({ y, at, lit, names }: { y: number; at: number; lit: (number | null)[]; names?: boolean }) => {
  // not at the top of the file: there, the fonts may not be loaded yet
  const widths = PARTS.map((p) => measure(p.text, SIZE, 500, true));
  const lefts = widths.map((_, i) => 960 - (widths.reduce((a, b) => a + b, 0) + GAP * 3) / 2 + widths.slice(0, i).reduce((a, b) => a + b + GAP, 0));
  return (
  <>
    {PARTS.map((p, i) => (
      <G key={p.text}>
        <Write x={lefts[i]} y={y} size={SIZE} mono at={at + i * 0.4} color="#77756C">{p.text}</Write>
        {lit[i] !== null ? <Write x={lefts[i]} y={y} size={SIZE} mono at={lit[i]!} color={p.color}>{p.text}</Write> : null}
        {names && lit[i] !== null ? (
          <>
            <Stroke d={`M ${lefts[i] + 4} ${y + 22} Q ${lefts[i] + widths[i] / 2} ${y + 30} ${lefts[i] + widths[i] - 4} ${y + 21}`} color={p.color} at={lit[i]!} />
            <Arrow from={[lefts[i] + widths[i] / 2, y + 130 + (i % 2) * 90]} to={[lefts[i] + widths[i] / 2, y + 42]} color={p.color} at={lit[i]! + 0.2} />
            <Write x={lefts[i] + widths[i] / 2} y={y + 180 + (i % 2) * 90} size={44} weight={650} anchor="middle" color={p.color} at={lit[i]! + 0.3}>{p.name}</Write>
          </>
        ) : null}
      </G>
    ))}
  </>
  );
};

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <Person x={400} y={400} s={0.95} hair="bun" mood="smile" at={0.4} />
      <G o={[[c("o3"), 0.45]]}>
        <Box x={700} y={210} w={820} h={600} r={40} at={c("o1", 0.2)} />
        {[["walk", "5 minutes", C.green], ["train", "20 minutes", C.blue], ["walk", "3 minutes", C.green]].map(([a, b, color], i) => (
          <G key={i}>
            <Stroke d={`M 800 ${330 + i * 160} A 16 16 0 1 1 799 ${330 + i * 160}`} color={color} at={c("o2", 0.05) + i * 0.7} />
            {i < 2 ? <Stroke d={`M 800 ${366 + i * 160} L 801 ${484 + i * 160}`} color={C.gray} at={c("o2", 0.15) + i * 0.7} /> : null}
            <Write x={860} y={360 + i * 160} size={52} weight={650} color={color} at={c("o2", 0.05) + i * 0.7}>{a}</Write>
            <Write x={1440} y={360 + i * 160} size={42} color={C.gray} anchor="end" at={c("o2", 0.6) + i * 0.3}>{b}</Write>
          </G>
        ))}
      </G>
      <Punch at={c("o3", 0.2)} y={930}>Postgres can do that, too</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={124} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>How to read a plan</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.1)}>with the word EXPLAIN</Write>
      <Words words={["Scan", "Cost", "Rows", "Truth"]} at={(i) => c("i2", 0.3) + i * 0.7} />
    </>
  ),
  look: ({ c }) => (
    <>
      <Write x={960} y={250} size={42} mono anchor="middle" color={C.gray} at={c.start + 0.3} dur={1.4}>EXPLAIN SELECT * FROM people WHERE name = 'user137042';</Write>
      <PlanLine y={470} at={c("a1", 0.05)} lit={[c("a3"), c("a4"), c("a5"), c("a6")]} names />
      <Punch at={c("a7", 0.1)} y={920}>one by one</Punch>
    </>
  ),
  scan: ({ c }) => (
    <>
      <G o={[[c("b3"), 0.35], [c("b5"), 1]]}>
        <Write x={480} y={230} size={56} mono anchor="middle" color={C.orange} at={c("b1", 0.02)}>Seq Scan</Write>
        <Write x={480} y={290} size={36} anchor="middle" color={C.gray} at={c("b1", 0.55)}>sequential: one after the other</Write>
        {Array.from({ length: 24 }, (_, i) => (
          <G key={i}>
            <Box x={190 + (i % 6) * 98} y={350 + Math.floor(i / 6) * 100} w={80} h={82} r={7} at={c("b1", 0.3) + i * 0.03} color={C.gray} seed={i + 1} />
            <Box x={190 + (i % 6) * 98} y={350 + Math.floor(i / 6) * 100} w={80} h={82} r={7} at={c("b2", 0.1) + i * 0.16} dur={0.25} color={C.orange} seed={i + 1} />
          </G>
        ))}
        <Write x={480} y={815} size={40} anchor="middle" color={C.orange} at={c("b2", 0.6)}>the whole table</Write>
      </G>
      <G at={c("b3")}>
        <Write x={1430} y={230} size={56} mono anchor="middle" color={C.green} at={c("b3", 0.08)}>Index Scan</Write>
        <Write x={1430} y={290} size={36} anchor="middle" color={C.gray} at={c("b3", 0.35)}>down the signposts</Write>
        {[0, 1, 2, 3].map((l) => (
          <G key={l}>
            {Array.from({ length: [1, 3, 7, 7][l] }, (_, i) => {
              const k = [1, 3, 7, 7][l];
              const hit = i === [0, 1, 4, 5][l];
              return <Box key={i} x={1430 + (i - (k - 1) / 2) * [0, 200, 98, 98][l] - 38} y={350 + l * 104} w={76} h={74} r={7} at={hit ? c("b3", 0.35) + l * 0.55 : c("b3", 0.15) + i * 0.02} color={hit ? (l === 3 ? C.lemon : C.green) : "#4A4A44"} seed={l * 9 + i + 1} />;
            })}
          </G>
        ))}
        <Write x={1430} y={815} size={40} anchor="middle" color={C.green} at={c("b3", 0.85)}>4 pages, and done</Write>
      </G>
      <Punch at={c("b5", 0.6)} y={960}>find the word scan</Punch>
    </>
  ),
  numbers: ({ c }) => (
    <>
      <PlanLine y={260} at={c.start - 2} lit={[null, c("c1", 0.1), c("c4", 0.05), c("c5", 0.05)]} />
      <G at={c("c1")} out={c("c4")}>
        <Write x={960} y={460} size={96} mono anchor="middle" color={C.orange} at={c("c1", 0.3)}>{`${from}..${to}`}</Write>
        <Arrow from={[560, 640]} to={[700, 490]} color={C.orange} at={c("c2", 0.1)} />
        <Write x={520} y={690} size={42} anchor="middle" at={c("c2", 0.15)}>until the first row</Write>
        <Arrow from={[1300, 640]} to={[1180, 490]} color={C.orange} at={c("c2", 0.6)} />
        <Write x={1340} y={690} size={42} anchor="middle" at={c("c2", 0.65)}>until everything is done</Write>
        <Punch at={c("c3", 0.2)} y={860}>points, not seconds</Punch>
      </G>
      <G at={c("c4")} o={[[c("c5"), 0.42]]}>
        <Write x={620} y={520} size={90} mono anchor="middle" color={C.blue} at={c("c4", 0.05)}>{rows}</Write>
        <Write x={620} y={610} size={44} anchor="middle" at={c("c4", 0.35)}>it expects 1 row</Write>
        <Write x={620} y={670} size={40} anchor="middle" color={C.gray} at={c("c4", 0.75)}>a guess</Write>
      </G>
      <G at={c("c5")}>
        <Write x={1300} y={520} size={90} mono anchor="middle" color={C.green} at={c("c5", 0.05)}>{width}</Write>
        <Write x={1300} y={610} size={44} anchor="middle" at={c("c5", 0.35)}>one row has about 22 bytes</Write>
      </G>
    </>
  ),
  real: ({ c }) => {
    const [, time, real, loops] = /\(actual (time=\S+) (rows=\S+) (loops=\d+)\)/.exec(ran[0])!;
    const hit = /Buffers: (.*)/.exec(ran.find((l) => l.includes("Buffers"))!)![1];
    return (
      <>
        <Write x={150} y={220} size={46} mono at={c("d1", 0.05)}>EXPLAIN</Write>
        <Write x={375} y={220} size={46} mono color={C.lemon} at={c("d2", 0.1)}>(ANALYZE, BUFFERS)</Write>
        <Write x={895} y={220} size={46} mono at={c("d1", 0.15)}>SELECT …</Write>
        <G at={c("d2", 0.3)}>
          <Box x={150} y={280} w={1620} h={440} at={c("d2", 0.3)} color="#4A4A44" />
          <Write x={190} y={350} size={36} mono color={C.gray} at={c("d2", 0.35)} dur={1}>{`${what}  (${cost} ${rows} ${width})`}</Write>
          <Write x={190} y={430} size={36} mono color={C.gray} at={c("d2", 0.55)}>{`(actual ${time}`}</Write>
          <Write x={860} y={430} size={36} mono color={C.gray} at={c("d2", 0.6)}>{real}</Write>
          <Write x={1110} y={430} size={36} mono color={C.gray} at={c("d2", 0.65)}>{`${loops})`}</Write>
          <Write x={190} y={430} size={36} mono color={C.green} at={c("d3", 0.05)}>{`(actual ${time}`}</Write>
          <Write x={860} y={430} size={36} mono color={C.green} at={c("d3", 0.15)}>{real}</Write>
          <Write x={1110} y={430} size={36} mono color={C.blue} at={c("d4", 0.05)}>{`${loops})`}</Write>
          <Write x={190} y={510} size={36} mono color={C.gray} at={c("d2", 0.8)}>{`Buffers: ${hit}`}</Write>
          <Write x={190} y={510} size={36} mono color={C.lemon} at={c("d5", 0.05)}>{`Buffers: ${hit}`}</Write>
        </G>
        <G at={c("d3")} out={c("d4")}><Meaning y={650} at={c("d3", 0.1)} word="actual">what really happened</Meaning></G>
        <G at={c("d4")} out={c("d5")}><Meaning y={650} at={c("d4", 0.2)} word="loops">how often this step was repeated</Meaning></G>
        <G at={c("d5")}>
          <Meaning x={560} y={610} at={c("d5", 0.45)} word="hit">it was already in memory</Meaning>
          <Meaning x={1330} y={610} at={c("d5", 0.8)} word="read">it wasn't</Meaning>
        </G>
        <Punch at={c("d6", 0.4)} y={880}>every line, with a translation</Punch>
      </>
    );
  },
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["EXPLAIN ANALYZE DELETE …", "What happens to the rows?"]} answers={[{ at: c("r1"), head: "They're really gone", sub: "analyze means: do it" }, { at: c("r2"), head: "So say BEGIN first, and ROLLBACK after", sub: "then nothing happened" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["It expects 1 row. 50,000 come.", "Is that a problem?"]} answers={[{ at: c("s1"), head: "It can be", sub: "the plan was made for one row" }, { at: c("s2"), head: "Why does it guess wrong?", sub: "that's the next lesson" }]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "Seq scan reads all, index scan jumps" }, { at: "m2", text: "Cost: points, not seconds" }, { at: "m3", text: "Rows: a guess. Actual rows: the truth" }, { at: "m4", text: "Analyze really runs the query" }]} /></G>
      <G at={c("m5")}>
        <Person x={620} y={420} s={1} hair="glasses" mood="smile" at={c("m5")} />
        <Label x={900} y={430} w={480} h={150} size={60} color={C.lemon} at={c("m5", 0.35)}>the planner</Label>
        <Write x={1140} y={670} size={40} color={C.gray} anchor="middle" at={c("m5", 0.6)}>how does it choose?</Write>
      </G>
    </>
  ),
};
