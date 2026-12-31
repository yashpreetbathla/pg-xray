import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { facts } from "../../facts";
import { PageSketch } from "../../PageSketch";
import { Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const Lock = ({ x, y, at, color = C.lemon, s = 1 }: { x: number; y: number; at: number; color?: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Box x={-34} y={0} w={68} h={54} r={9} at={at} color={color} fill="#000" />
    <Stroke d="M -20 0 L -20 -20 C -20 -50 20 -50 20 -20 L 20 0" color={color} at={at + 0.1} />
    <Stroke d="M 0 20 L 0 34" color={color} at={at + 0.3} w={5} />
  </g>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.42]]}>
        <Person x={370} y={420} s={0.95} hair="bun" mood="smile" at={0.3} />
        <Person x={1550} y={420} s={0.95} hair="short" mood="smile" at={0.6} />
        <Label x={760} y={400} w={400} h={150} color={C.lemon} size={52} at={c("o1", 0.1)}>1 ticket left</Label>
        <Arrow from={[560, 475]} to={[745, 475]} at={c("o1", 0.6)} />
        <Arrow from={[1360, 475]} to={[1175, 475]} at={c("o1", 0.65)} />
        <Write x={960} y={660} size={56} weight={650} anchor="middle" at={c("o2")}>who?</Write>
      </G>
      <Punch at={c("o3", 0.4)} y={880}>not both of them</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={124} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>Two people, one row</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1")}>locks, and how they go wrong</Write>
      <Words words={["Wait", "Find the lock", "Deadlock"]} at={(i) => c("i2", 0.15 + i * 0.3)} />
    </>
  ),
  wait: ({ c }) => (
    <>
      <G o={[[c("w3"), 0.35]]}>
        <Write x={960} y={210} size={46} anchor="middle" color={C.green} at={c("w1", 0.2)}>reader + writer: nobody waits</Write>
        <Write x={960} y={290} size={46} anchor="middle" color={C.red} at={c("w2", 0.1)}>writer + writer: ?</Write>
      </G>
      <Person x={330} y={500} s={0.85} hair="glasses" at={c("w3")} label="you" />
      <Label x={720} y={510} w={480} h={120} at={c("w3", 0.2)} color={C.lemon}>ada   10 → 11</Label>
      <Arrow from={[510, 570]} to={[705, 570]} color={C.lemon} at={c("w3", 0.3)} />
      <Lock x={1140} y={490} at={c("w3", 0.65)} />
      <Write x={960} y={690} size={36} color={C.gray} anchor="middle" at={c("w3", 0.75)}>not committed yet</Write>
      <G at={c("w4")}>
        <Person x={1590} y={500} s={0.85} hair="long" at={c("w4")} label="somebody else" />
        <Arrow from={[1410, 570]} to={[1215, 570]} color={C.blue} at={c("w4", 0.4)} />
      </G>
      <Punch at={c("w4", 0.7)} y={940}>and now?</Punch>
    </>
  ),
  lock: ({ c }) => (
    <>
      <G out={c("l3") - 0.1}>
        <Title at={c.start + 0.1}>Where is the lock?</Title>
        <Box x={700} y={290} w={520} h={560} at={c("l1", 0.5)} color={C.gray} />
        {Array.from({ length: 7 }, (_, i) => <Write key={i} x={760} y={370 + i * 70} size={38} color={C.gray} at={c("l1", 0.6) + i * 0.1}>{i < 6 ? `row ${i + 1}: locked` : "…"}</Write>)}
        <Stroke d="M 690 850 Q 960 560 1240 290" color={C.red} w={8} at={c("l2", 0.05)} />
        <Punch at={c("l2", 0.55)} y={960}>it's written into the row</Punch>
      </G>
      <G at={c("l3")}>
        <PageSketch x={250} y={200} w={1140} h={660} from={facts.hot.before.page} frameAt={c("l3")} />
        <Write x={1480} y={450} size={46} weight={650} color={C.orange} at={c("l3", 0.2)}>xmax</Write>
        <G o={[[c("l4"), 0.42]]}><Write x={1480} y={510} size={36} color={C.gray} at={c("l3", 0.5)}>1. replaced by …</Write></G>
        <Write x={1480} y={570} size={36} color={C.lemon} at={c("l4", 0.3)}>2. only locked by …</Write>
        <Lock x={1330} y={790} at={c("l4", 0.6)} s={0.8} />
      </G>
      <Punch at={c("l5", 0.4)}>a million locks, no longer list</Punch>
    </>
  ),
  deadlock: ({ c }) => (
    <>
      <Person x={420} y={330} s={0.85} hair="glasses" at={c("d1")} label="you" />
      <Person x={1500} y={330} s={0.85} hair="long" at={c("d1", 0.3)} label="somebody else" />
      <Label x={720} y={290} w={480} h={110} at={c("d2")} color={C.lemon}>ada</Label>
      <Label x={720} y={530} w={480} h={110} at={c("d3")} color={C.blue}>grace</Label>
      <Lock x={1140} y={280} at={c("d2", 0.35)} />
      <Lock x={1140} y={520} at={c("d3", 0.3)} color={C.blue} />
      <Arrow from={[590, 340]} to={[705, 340]} color={C.lemon} at={c("d2", 0.3)} />
      <Arrow from={[590, 480]} to={[705, 575]} color={C.red} at={c("d2", 0.75)} />
      <Arrow from={[1330, 560]} to={[1215, 585]} color={C.blue} at={c("d3", 0.25)} />
      <Arrow from={[1330, 440]} to={[1215, 360]} color={C.red} at={c("d3", 0.75)} />
      <Write x={960} y={760} size={48} color={C.red} anchor="middle" at={c("d4", 0.2)}>each one waits for the other</Write>
      <Punch at={c("d5")} y={930}>deadlock</Punch>
    </>
  ),
  order: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>Same order, always</Title>
      <Label x={560} y={420} w={320} h={130} at={c("r2", 0.45)} color={C.lemon}>1. ada</Label>
      <Label x={1100} y={420} w={320} h={130} at={c("r2", 0.65)} color={C.blue}>2. grace</Label>
      <Arrow from={[895, 485]} to={[1085, 485]} at={c("r2", 0.6)} />
      <G at={c("r3")}>
        <Person x={330} y={400} s={0.55} hair="long" at={c("r3")} />
        <Write x={330} y={590} size={36} color={C.orange} anchor="middle" at={c("r3", 0.35)}>waits here</Write>
        <Person x={1590} y={400} s={0.55} hair="glasses" mood="smile" at={c("r3")} />
        <Write x={1590} y={590} size={36} color={C.green} anchor="middle" at={c("r3", 0.4)}>can finish</Write>
      </G>
      <Punch at={c("r4", 0.15)} y={820}>and keep it short</Punch>
      <Write x={960} y={890} size={38} color={C.gray} anchor="middle" at={c("r4", 0.55)}>a lock lives until you commit</Write>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["Adding a column takes 1 millisecond.", "Why does the whole website stop?"]} answers={[{ at: c("a1"), head: "It waits for a lock on the table", sub: "a long query is still reading" }, { at: c("a2"), head: "And everybody waits behind it", sub: "even those who only read" }, { at: c("a3"), head: "Set lock_timeout, and try again", sub: "better to fail fast than to block everybody" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["You forget to commit, and go for lunch.", "What happens?"]} answers={[{ at: c("b1"), head: "Your lock stays", sub: "who wants that row, waits for you" }, { at: c("b2"), head: "VACUUM is held back, too", sub: "your transaction is still open" }, { at: c("b3"), head: "There's a timeout for that", sub: "idle_in_transaction_session_timeout" }]} />,
  play: ({ c }) => <Playground c={c} commands={["LOCK TABLE users;", "SELECT … FOR UPDATE;", "pg_locks"]} />,
  remember: ({ c }) => <Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "Two writers, one row: the second waits" }, { at: "m2", text: "The lock is written into the row" }, { at: "m3", text: "Deadlock: Postgres stops one of the two" }, { at: "m4", text: "Same order, short transactions" }]} />,
};
