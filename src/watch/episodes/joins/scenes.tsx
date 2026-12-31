import { Arrow, Box, C, Chip, G, Label, Punch, Stroke, Title, Write } from "../../ink";
import { Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const Cell = ({ x, y, at, children, color = C.bone, w = 150 }: { x: number; y: number; at: number; children: string; color?: string; w?: number }) => <Label x={x} y={y} w={w} h={70} size={36} at={at} color={color}>{children}</Label>;

const LEFT = [1, 2, 3, 5, 6];
const RIGHT = [2, 3, 3, 4, 6];

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.35]]}>
        <Write x={430} y={230} size={42} anchor="middle" at={c("o1", 0.2)}>200,000 people</Write>
        <Write x={1490} y={230} size={42} anchor="middle" at={c("o1", 0.65)}>100,000 orders</Write>
        {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} x={290} y={270 + i * 84} w={280} h={64} at={c("o1", 0.25) + i * 0.08} seed={i + 1} />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} x={1350} y={270 + i * 84} w={280} h={64} at={c("o1", 0.7) + i * 0.08} color={C.blue} seed={i + 1} />)}
      </G>
      <G at={c("o2")} o={[[c("o3", 0.6), 0.3]]}>
        {Array.from({ length: 36 }, (_, i) => <Stroke key={i} d={`M 580 ${302 + Math.floor(i / 6) * 84} L 1340 ${302 + (i % 6) * 84}`} color={C.red} w={1.6} at={c("o3", 0.05) + i * 0.05} dur={0.4} />)}
        <G out={c("o3")}><Write x={960} y={530} size={90} weight={700} color={C.lemon} anchor="middle" at={c("o2")}>?</Write></G>
      </G>
      <Punch at={c("o3", 0.55)} y={930} color={C.red}>20,000,000,000 comparisons</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={128} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>Three ways to join</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.5)}>and when Postgres takes which one</Write>
      <Words words={["A loop", "A hash table", "A zipper"]} at={(i) => c("i2", [0, 0.3, 0.68][i])} />
    </>
  ),
  loop: ({ c }) => (
    <>
      <Title at={c("l1")}>The nested loop</Title>
      <Write x={330} y={310} size={36} color={C.gray} at={c("l2")}>people</Write>
      {[1, 2, 3, 4, 5].map((k, i) => <Cell key={k} x={330} y={340 + i * 92} at={c("l2") + i * 0.1} color={i < 2 ? C.lemon : C.bone}>{`${k}`}</Cell>)}
      <Label x={840} y={440} w={300} h={170} color={C.green} at={c("l2", 0.35)}>index</Label>
      <Write x={990} y={660} size={36} color={C.gray} anchor="middle" at={c("l2", 0.45)}>on orders</Write>
      <Write x={1480} y={310} size={36} color={C.gray} at={c("l2", 0.4)}>orders</Write>
      {["cup", "book", "lamp"].map((o, i) => <Cell key={o} x={1480} y={i === 2 ? 540 : 340 + i * 92} w={190} color={C.blue} at={i === 2 ? c("l2", 0.9) : c("l2", 0.5) + i * 0.2}>{o}</Cell>)}
      <Arrow from={[495, 375]} to={[825, 490]} color={C.lemon} at={c("l2", 0.38)} />
      <Arrow from={[1155, 490]} to={[1465, 380]} color={C.lemon} at={c("l2", 0.48)} />
      <Arrow from={[495, 467]} to={[825, 530]} color={C.lemon} at={c("l2", 0.78)} />
      <Arrow from={[1155, 540]} to={[1465, 574]} color={C.lemon} at={c("l2", 0.86)} />
      <G at={c("l3")} out={c("l4")}><Punch at={c("l3", 0.1)} y={920} color={C.green}>5 people: 5 quick jumps</Punch></G>
      <G at={c("l4")}><Punch at={c("l4", 0.1)} y={920} color={C.red}>200,000 people: 200,000 jumps</Punch></G>
    </>
  ),
  hash: ({ c }) => (
    <>
      <Title at={c("h1")}>The hash join</Title>
      {[0, 1, 2, 3].map((b) => (
        <G key={b}>
          <Box x={760} y={290 + b * 140} w={420} h={118} at={c("h2", 0.3) + b * 0.12} color={C.lemon} seed={b + 1} />
          <Write x={740} y={362 + b * 140} size={34} color={C.gray} anchor="end" at={c("h2", 0.4) + b * 0.12}>{`box ${b}`}</Write>
        </G>
      ))}
      <Write x={270} y={290} size={36} color={C.gray} anchor="middle" at={c("h2", 0.1)}>people</Write>
      {[1, 2, 3, 4, 5, 6].map((k, i) => {
        const b = k % 4;
        const t = c("h2", 0.42) + i * 0.4;
        const slot = [1, 2, 3, 4, 5, 6].filter((q) => q % 4 === b).indexOf(k);
        return <Chip key={k} k={[[t, 270, 340 + i * 80], [t + 0.7, 850 + slot * 150, 349 + b * 140]]} at={c("h2", 0.12) + i * 0.06} color={C.lemon} size={34}>{`id ${k}`}</Chip>;
      })}
      <G at={c("h3")}>
        <Write x={1640} y={290} size={36} color={C.gray} anchor="middle" at={c("h3")}>orders</Write>
        {[6, 3, 1].map((k, i) => {
          const t = c("h3", 0.4) + i * 0.9;
          return <Chip key={k} k={[[t, 1640, 350 + i * 90], [t + 0.7, 1260, 349 + (k % 4) * 140]]} at={c("h3", 0.1) + i * 0.1} color={C.blue} size={34}>{`for ${k}`}</Chip>;
        })}
        <Write x={1640} y={720} size={36} color={C.blue} anchor="middle" at={c("h3", 0.75)}>only one box</Write>
      </G>
      <Punch at={c("h4")} y={960}>every table is read just once</Punch>
    </>
  ),
  merge: ({ c }) => {
    const hops: [string, number, number, number, boolean][] = [["g3", 0, 0, 0, false], ["g3", 0.22, 1, 0, true], ["g3", 0.55, 2, 1, true], ["g3", 0.75, 2, 2, true], ["g4", 0.1, 3, 3, false], ["g4", 0.4, 4, 4, true]];
    const k = (side: 0 | 1): [number, number, number][] => hops.flatMap(([l, f, a, b]) => { const t = c(l, f); const y = 372 + (side ? b : a) * 100; return [[t, side ? 1270 : 650, y]] as [number, number, number][]; });
    return (
      <>
        <Title at={c("g1")}>The merge join</Title>
        <Write x={810} y={305} size={36} color={C.gray} anchor="middle" at={c("g2", 0.1)}>people</Write>
        <Write x={1110} y={305} size={36} color={C.gray} anchor="middle" at={c("g2", 0.1)}>orders</Write>
        {LEFT.map((v, i) => <Cell key={i} x={735} y={335 + i * 100} at={c("g2", 0.1) + i * 0.1}>{String(v)}</Cell>)}
        {RIGHT.map((v, i) => <Cell key={i} x={1035} y={335 + i * 100} color={C.blue} at={c("g2", 0.15) + i * 0.1}>{String(v)}</Cell>)}
        <Chip k={k(0)} at={c("g2", 0.7)} color={C.lemon} size={32}>here</Chip>
        <Chip k={k(1)} at={c("g2", 0.75)} color={C.lemon} size={32}>here</Chip>
        {hops.filter((h) => h[4]).map(([l, f, a, b], i) => <Stroke key={i} d={`M 892 ${370 + a * 100} L 1028 ${370 + b * 100}`} color={C.green} w={6} at={c(l, f) + 0.25} dur={0.3} />)}
        <Write x={1450} y={560} size={40} color={C.green} at={c("g3", 0.6)}>a match</Write>
        <Punch at={c("g4", 0.05)} y={930}>never go back</Punch>
        <Write x={960} y={1000} size={38} color={C.gray} anchor="middle" at={c("g4", 0.5)}>but both lists must be sorted</Write>
      </>
    );
  },
  memory: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>When it doesn't fit</Title>
      <Box x={260} y={320} w={620} h={360} at={c("k1", 0.3)} color={C.lemon} />
      <Write x={570} y={300} size={40} color={C.lemon} anchor="middle" at={c("k1", 0.6)}>work_mem</Write>
      {[0, 1, 2, 3].map((i) => <Label key={i} x={300 + (i % 2) * 280} y={360 + Math.floor(i / 2) * 150} w={250} h={120} size={36} at={c("k1", 0.35) + i * 0.1}>{`box ${i}`}</Label>)}
      <G at={c("k2")}>
        <Stroke d="M 1000 280 L 1001 740" color="#4A4A44" at={c("k2")} />
        <Write x={1390} y={300} size={40} color={C.gray} anchor="middle" at={c("k2", 0.7)}>the disk</Write>
        {[0, 1, 2].map((i) => <Label key={i} x={1130} y={330 + i * 120} w={520} h={96} size={36} color={C.orange} at={c("k2", 0.4) + i * 0.35}>{`part ${i + 2}: for later`}</Label>)}
        <Arrow from={[890, 500]} to={[1115, 440]} color={C.orange} at={c("k2", 0.45)} />
      </G>
      <G at={c("k4")}>
        <Write x={960} y={820} size={44} anchor="middle" at={c("k4", 0.2)}>× every sort   × every join   × every connection</Write>
      </G>
      <Punch at={c("k4", 0.78)} y={930} color={C.red}>so don't just set it to 1 GB</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["Postgres expects 5 rows.", "But 100,000 come. What happens?"]} answers={[{ at: c("a1"), head: "The loop runs 100,000 times", sub: "it was chosen for five" }, { at: c("a2"), head: "A very common slow query", sub: "look for “guess 5, real 100,000”" }, { at: c("a3"), head: "Wrong guess, wrong way", sub: "fix the guess, and the plan fixes itself" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["There's no index on the orders.", "Which join is still a good one?"]} answers={[{ at: c("b1"), head: "The hash join", sub: "it reads both tables once" }, { at: c("b2"), head: "Not the loop", sub: "it would read all orders for every person" }]} />,
  play: ({ c }) => <Playground c={c} commands={["LEFT JOIN orders …", "hashint4(id) % 8", "GROUP BY p.city"]} />,
  remember: ({ c }) => <Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "Loop: a few rows, and an index" }, { at: "m2", text: "Hash: a lot of rows" }, { at: "m3", text: "Merge: two sorted lists" }, { at: "m4", text: "Too little memory: parts on the disk" }]} />,
};
