import { Arrow, Box, C, Chip, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { facts } from "../../facts";
import { Playground, Question, Remember, Words } from "../../parts";
import { PlanSketch } from "../../PlanSketch";
import type { SceneDraw } from "../../types";

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.42]]}>
        <Person x={300} y={420} s={0.85} hair="long" mood="flat" at={0.3} />
        <Label x={1500} y={400} w={280} h={150} at={c("o1", 0.1)}>next city</Label>
        {[["walk", 0.45, -230, C.red, "5 hours"], ["drive", 0.62, 0, C.orange, "40 minutes"], ["train", 0.82, 230, C.green, "25 minutes"]].map(([w, f, bend, color, time]) => (
          <G key={String(w)}>
            <Arrow from={[480, 475]} to={[1485, 475]} bend={Number(bend)} color={String(color)} at={c("o1", Number(f))} dur={0.9} />
            <Write x={965} y={(Number(bend) > 0 ? 520 : 457) + Number(bend) * 0.5} size={40} color={String(color)} anchor="end" at={c("o1", Number(f)) + 0.3}>{String(w)}</Write>
            <Write x={985} y={(Number(bend) > 0 ? 520 : 457) + Number(bend) * 0.5} size={32} color={C.gray} at={c("o2", 0.5)}>{`about ${time}?`}</Write>
          </G>
        ))}
      </G>
      <Punch at={c("o3", 0.2)} y={900}>for every single query</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={108} weight={750} anchor="middle" at={c.start + 0.2} dur={1}>How Postgres makes a plan</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.2)}>you say what, it decides how</Write>
      <Words words={["The points", "The guess", "The mistake"]} at={(i) => c("i3") + i * 0.7} />
    </>
  ),
  choice: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>Read, or jump?</Title>
      <G>
        <Write x={150} y={330} size={46} weight={650} color={C.orange} at={c("c1", 0.4)}>read everything</Write>
        {Array.from({ length: 14 }, (_, i) => <Box key={i} x={150 + i * 116} y={360} w={96} h={92} r={8} at={c("c1", 0.42) + i * 0.05} color={C.orange} seed={i + 1} />)}
        <Arrow from={[150, 490]} to={[1760, 490]} color={C.orange} at={c("c1", 0.55)} dur={0.9} />
      </G>
      <G>
        <Write x={150} y={610} size={46} weight={650} color={C.green} at={c("c1", 0.72)}>jump with an index</Write>
        {Array.from({ length: 14 }, (_, i) => <Box key={i} x={150 + i * 116} y={640} w={96} h={92} r={8} at={c("c1", 0.72) + i * 0.03} color={[5, 8, 12].includes(i) ? C.green : "#4A4A44"} seed={i + 1} />)}
        {[5, 8, 12].map((k, i) => <Arrow key={k} from={[[630, 788, 1136][i], [596, 630, 630][i]]} to={[198 + k * 116 - 6, 632]} bend={[-14, -44, -56][i]} color={C.green} at={c("c2", 0.2) + i * 0.4} dur={0.3} />)}
      </G>
      <Write x={960} y={830} size={42} color={C.gray} anchor="middle" at={c("c3", 0.5)}>1,000 eggs, one by one?</Write>
      <Punch at={c("c4", 0.7)} y={960}>90 percent: read, or jump?</Punch>
    </>
  ),
  cost: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>Points, not seconds</Title>
      <G o={[[c("k4"), 0.42]]}>
        {[["read a page, in order", "1", "k2", 0], ["jump to a page", "4", "k2", 0.55], ["look at a row", "0.0125", "k3", 0.1]].map(([a, b, l, f], i) => (
          <G key={String(a)}>
            <Write x={430} y={330 + i * 82} size={46} at={c(String(l), Number(f))}>{String(a)}</Write>
            <Write x={1420} y={330 + i * 82} size={50} weight={650} color={i === 1 ? C.orange : C.lemon} anchor="end" at={c(String(l), Number(f)) + 0.4}>{String(b)}</Write>
          </G>
        ))}
      </G>
      <G at={c("k4")}>
        <Write x={430} y={640} size={44} at={c("k4", 0.1)}>1,274 pages × 1</Write>
        <Write x={1420} y={640} size={44} anchor="end" at={c("k4", 0.2)}>1,274</Write>
        <Write x={430} y={706} size={44} at={c("k4", 0.35)}>200,000 rows × 0.0125</Write>
        <Write x={1420} y={706} size={44} anchor="end" at={c("k4", 0.45)}>2,500</Write>
        <Stroke d="M 1180 734 Q 1300 730 1430 735" color={C.gray} at={c("k4", 0.55)} />
        <Write x={1420} y={796} size={56} weight={700} color={C.lemon} anchor="end" at={c("k4", 0.65)}>3,774</Write>
        <Write x={1450} y={794} size={32} color={C.gray} at={c("k4", 0.85)}>just like in EXPLAIN</Write>
      </G>
      <Punch at={c("k5", 0.5)} y={940}>the cheapest one wins</Punch>
    </>
  ),
  guess: ({ c }) => (
    <>
      <G o={[[c("g3"), 0.42]]}>
        <Write x={960} y={205} size={46} anchor="middle" at={c("g1", 0.3)}>how many rows will come out?</Write>
        {Array.from({ length: 60 }, (_, i) => {
          return <Box key={i} x={210 + (i % 20) * 75} y={260 + Math.floor(i / 20) * 66} w={58} h={48} r={6} at={c("g1", 0.4) + i * 0.012} dur={0.3} color={C.gray} seed={i + 1} />;
        })}
        {[3, 11, 17, 22, 29, 36, 44, 47, 55].map((i, k) => <Box key={i} x={210 + (i % 20) * 75} y={260 + Math.floor(i / 20) * 66} w={58} h={48} r={6} at={c("g2", 0.2) + k * 0.12} dur={0.3} color={C.lemon} seed={i + 1} />)}
        <Write x={960} y={510} size={38} color={C.lemon} anchor="middle" at={c("g2", 0.6)}>a sample of 30,000 rows</Write>
      </G>
      <G at={c("g3")}>
        <Box x={430} y={570} w={1060} h={230} at={c("g3")} color={C.gray} />
        <Write x={470} y={630} size={38} at={c("g3", 0.3)}>city: 50 different values</Write>
        <Write x={470} y={690} size={38} at={c("g3", 0.55)}>each one about 2 percent</Write>
        <Write x={470} y={750} size={38} color={C.gray} at={c("g3", 0.8)}>country: 5 different values, 20 percent each</Write>
      </G>
      <Punch at={c("g4", 0.35)} y={930}>2 % of 200,000 = 4,000</Punch>
    </>
  ),
  wrong: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>The classic mistake</Title>
      <G>
        <Stroke d="M 560 380 C 760 380 800 480 800 540 C 800 640 700 720 540 720 C 370 720 280 640 280 545 C 280 450 380 380 560 380" color={C.gray} at={c("w2", 0.15)} dur={0.9} />
        <Write x={540} y={350} size={38} color={C.gray} anchor="middle" at={c("w2", 0.2)}>country 0</Write>
        <Stroke d="M 540 510 C 610 510 640 550 640 590 C 640 640 600 666 540 666 C 480 666 444 640 444 590 C 444 545 480 510 540 510" color={C.lemon} at={c("w2", 0.5)} dur={0.8} />
        <Write x={542} y={602} size={36} color={C.lemon} anchor="middle" at={c("w2", 0.6)}>city 7</Write>
        <Write x={540} y={780} size={36} color={C.gray} anchor="middle" at={c("w2", 0.8)}>completely inside</Write>
      </G>
      <G at={c("w3")}>
        <Write x={980} y={420} size={46} at={c("w3", 0.35)}>city 7: 2 %</Write>
        <Write x={980} y={500} size={46} at={c("w3", 0.55)}>country 0: 20 %</Write>
        <Write x={980} y={590} size={46} color={C.red} at={c("w3", 0.85)}>2 % × 20 % = 0.4 %</Write>
        <Write x={980} y={690} size={56} weight={650} color={C.red} at={c("w4", 0.3)}>about 800 people?</Write>
      </G>
      <Punch at={c("w4", 0.65)} y={930}>how many are there really?</Punch>
    </>
  ),
  read: ({ c }) => (
    <>
      <Write x={960} y={190} size={50} mono anchor="middle" at={c("r1", 0.3)}>EXPLAIN ANALYZE</Write>
      <PlanSketch plan={facts.plans.city} x={500} y={300} w={920} at={c("r1", 0.5)} rowsAt={c("r2", 0.2)} />
      <G at={c("r2", 0.5)}>
        <Arrow from={[1430, 600]} to={[1170, 440]} color={C.red} at={c("r2", 0.6)} />
        <Write x={1440} y={640} size={42} color={C.red} at={c("r2", 0.7)}>far away</Write>
      </G>
      <Punch at={c("r3", 0.1)} y={830}>the trouble starts here</Punch>
      <Write x={960} y={900} size={38} color={C.gray} anchor="middle" at={c("r3", 0.6)}>every step above builds on it</Write>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["Fast yesterday, slow today.", "Nobody changed the query. Why?"]} answers={[{ at: c("a1"), head: "Maybe there's a new plan", sub: "the same query can be run in many ways" }, { at: c("a2"), head: "The table grew, or the sample is old", sub: "especially after a big import" }, { at: c("a3"), head: "Run ANALYZE", sub: "it only reads a sample, so it's cheap" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Ten rows, and an index.", "Postgres doesn't use it. Is it a bug?"]} answers={[{ at: c("b1"), head: "No: ten rows are one page", sub: "an index would be at least one page more" }, { at: c("b2"), head: "It just reads that page", sub: "nothing is cheaper" }]} />,
  play: ({ c }) => <Playground c={c} commands={["pg_stats", "ANALYZE people;", "SELECT … AS points"]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "You say what, the planner says how" }, { at: "m2", text: "The fewest points win" }, { at: "m3", text: "Points come from a guess, from a sample" }, { at: "m4", text: "Look for the wrong guess" }]} /></G>
      <G at={c("m5")}>
        <Label x={440} y={430} w={420} h={150} at={c("m5")}>people</Label>
        <Label x={1060} y={430} w={420} h={150} color={C.lemon} at={c("m5", 0.5)}>orders</Label>
        <Chip k={[[0, 960, 505]]} at={c("m5", 0.7)} color={C.orange} size={40}>+</Chip>
      </G>
    </>
  ),
};
