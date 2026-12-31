import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const Camera = ({ x, y, at, s = 1, color = C.lemon }: { x: number; y: number; at: number; s?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Box x={-90} y={-50} w={180} h={120} r={16} at={at} color={color} fill="#000" />
    <Stroke d="M -34 -52 L -22 -78 L 22 -78 L 34 -52" color={color} at={at + 0.1} />
    <Stroke d="M 36 10 A 36 36 0 1 1 35.9 9" color={color} at={at + 0.2} />
  </g>
);
const Copy = ({ x, y, w = 440, at, text, sub, color = C.bone }: { x: number; y: number; w?: number; at: number; text: string; sub?: string; color?: string }) => (
  <G>
    <Label x={x} y={y} w={w} h={96} at={at} color={color}>{text}</Label>
    {sub ? <Write x={x + w + 30} y={y + 62} size={36} color={C.gray} at={at + 0.4}>{sub}</Write> : null}
  </G>
);
const Timeline = ({ y, at }: { y: number; at: number }) => <Arrow from={[240, y]} to={[1700, y]} color={C.gray} at={at} dur={1} />;
const Query = ({ x, y, at, text, seen }: { x: number; y: number; at: number; text: string; seen?: string }) => (
  <G>
    <Label x={x - 110} y={y - 160} w={220} h={90} at={at} size={38}>{text}</Label>
    <Arrow from={[x, y - 62]} to={[x, y - 10]} color={C.bone} at={at + 0.3} />
    {seen ? <Write x={x} y={y - 190} size={48} weight={700} color={C.lemon} anchor="middle" at={at + 0.5}>{seen}</Write> : null}
  </G>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3", 0.35), 0.42]]}>
        <Person x={420} y={410} s={1} hair="bun" mood="flat" at={0.3} />
        <Label x={760} y={360} w={320} h={160} size={84} color={C.lemon} at={c("o2", 0.2)}>10</Label>
        <Arrow from={[1100, 440]} to={[1240, 440]} color={C.gray} at={c("o2", 0.5)} />
        <Label x={1260} y={360} w={320} h={160} size={84} color={C.orange} at={c("o2", 0.7)}>11</Label>
      </G>
      <Punch at={c("o3", 0.4)} y={880}>did the world change?</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={124} weight={750} anchor="middle" at={c.start + 0.2} dur={0.8}>What can you see?</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.4)}>snapshots and isolation levels</Write>
      <Words words={["The photo", "Every query", "Only once"]} at={(i) => c("i2") + i * 0.8} />
    </>
  ),
  photo: ({ c }) => (
    <>
      <Camera x={330} y={330} at={c("p2", 0.4)} s={1.3} />
      <Write x={330} y={480} size={40} color={C.lemon} anchor="middle" at={c("p2", 0.75)}>snapshot</Write>
      <G at={c("p3", 0.4)} o={[[c("p4"), 0.42]]}>
        <Write x={170} y={590} size={36} color={C.green} at={c("p3", 0.5)}>finished: 1 to 663</Write>
        <Write x={170} y={645} size={36} color={C.orange} at={c("p3", 0.8)}>still running: 664</Write>
      </G>
      <Copy x={760} y={260} at={c("p1", 0.3)} text="ada   10" sub="written by 662" />
      <Copy x={760} y={420} at={c("p1", 0.6)} text="ada   11" sub="written by 664" />
      <G at={c("p4", 0.3)}>
        <Write x={1590} y={322} size={42} color={C.green} at={c("p4", 0.7)}>I see it</Write>
        <Write x={1590} y={482} size={42} color={C.red} at={c("p4", 0.85)}>not yet</Write>
      </G>
      <G at={c("p5")}>
        <Copy x={760} y={640} at={c("p5")} text="ken   40" sub="replaced by 660" color={C.gray} />
        <Write x={1590} y={702} size={42} color={C.red} at={c("p5", 0.75)}>skip it</Write>
      </G>
      <Punch at={c("p6")} y={930}>a list of numbers, no rows</Punch>
    </>
  ),
  usual: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>Read committed</Title>
      <Write x={960} y={262} size={38} color={C.gray} anchor="middle" at={c("u2", 0.5)}>what you get, if you don't ask</Write>
      <Timeline y={640} at={c("u1")} />
      {[0, 1].map((i) => <Camera key={i} x={560 + i * 760} y={760} s={0.8} at={c("u1", 0.35 + i * 0.25)} />)}
      <Query x={560} y={640} at={c("u3", 0.4)} text="read" seen="10" />
      <G at={c("u4")}>
        <Stroke d="M 940 600 L 940 680" color={C.blue} w={6} at={c("u4", 0.2)} />
        <Write x={940} y={570} size={40} color={C.blue} anchor="middle" at={c("u4", 0.25)}>+1, commit</Write>
        <Query x={1320} y={640} at={c("u4", 0.6)} text="read" seen="?" />
      </G>
      <Punch at={c("u1", 0.5)} y={930}>a new photo for every query</Punch>
    </>
  ),
  strict: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>Repeatable read</Title>
      <Write x={960} y={262} size={38} color={C.gray} anchor="middle" at={c("s1", 0.5)}>one report, one moment</Write>
      <Timeline y={640} at={c("s2")} />
      <Camera x={560} y={760} s={0.8} at={c("s2", 0.45)} />
      <Query x={560} y={640} at={c("s2", 0.75)} text="read" seen="10" />
      <Arrow from={[650, 780]} to={[1320, 670]} bend={70} color={C.lemon} at={c("s3", 0.4)} dur={0.9} />
      <G at={c("s4")}>
        <Stroke d="M 940 600 L 940 680" color={C.blue} w={6} at={c("s4", 0.1)} />
        <Write x={940} y={570} size={40} color={C.blue} anchor="middle" at={c("s4", 0.15)}>+1, commit</Write>
        <Query x={1320} y={640} at={c("s4", 0.5)} text="read" seen="?" />
      </G>
      <Punch at={c("s3")} y={950}>one photo for everything</Punch>
    </>
  ),
  conflict: ({ c }) => (
    <>
      <G out={c("c4") - 0.1}>
        <Box x={330} y={270} w={420} h={260} at={c("c2")} color={C.lemon} />
        <Write x={540} y={340} size={36} color={C.gray} anchor="middle" at={c("c2", 0.05)}>your photo</Write>
        <Write x={540} y={455} size={84} weight={700} anchor="middle" color={C.lemon} at={c("c2", 0.15)}>10</Write>
        <Box x={1170} y={270} w={420} h={260} at={c("c2", 0.3)} color={C.blue} />
        <Write x={1380} y={340} size={36} color={C.gray} anchor="middle" at={c("c2", 0.35)}>the real table</Write>
        <Write x={1380} y={455} size={84} weight={700} anchor="middle" color={C.blue} at={c("c2", 0.5)}>11</Write>
        <Write x={960} y={430} size={90} color={C.red} anchor="middle" at={c("c2", 0.6)}>≠</Write>
        <G at={c("c3")}>
          <Label x={420} y={660} w={320} h={110} at={c("c3", 0.3)} color={C.red}>error</Label>
          <Arrow from={[760, 715]} to={[880, 715]} at={c("c3", 0.5)} />
          <Label x={900} y={660} w={320} h={110} at={c("c3", 0.55)} color={C.green}>try again</Label>
          <Arrow from={[1240, 715]} to={[1350, 715]} at={c("c3", 0.75)} />
          <Camera x={1470} y={710} s={0.85} at={c("c3", 0.8)} />
        </G>
        <Punch at={c("c1", 0.3)} y={930}>not a bug: a promise</Punch>
      </G>
      <G at={c("c4")}>
        {[["read committed", "a photo per query", C.bone], ["repeatable read", "a photo per transaction", C.bone], ["serializable", "as if one after the other", C.lemon]].map(([a, b, color], i) => (
          <G key={a}>
            <Label x={420} y={260 + i * 190} w={480} h={130} at={c("c4") + i * 0.3} color={color}>{a}</Label>
            <Write x={950} y={340 + i * 190} size={42} color={C.gray} at={i === 2 ? c("c5", 0.2) : c("c4") + 0.4 + i * 0.3}>{b}</Write>
          </G>
        ))}
        <Punch at={c("c5", 0.65)} y={950}>stricter: try again more often</Punch>
      </G>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["Can you see a change that", "isn't committed yet?"]} answers={[{ at: c("a1"), head: "Not in Postgres", sub: "not in any mode" }, { at: c("a2"), head: "“Read uncommitted” exists", sub: "but it behaves like read committed" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Your program reads the score, adds one,", "and writes it back. What can go wrong?"]} answers={[{ at: c("b1"), head: "One point gets lost", sub: "both read 10, and both write 11" }, { at: c("b2"), head: "Let the database add", sub: "SET score = score + 1" }, { at: c("b3"), head: "Or lock the row first", sub: "SELECT … FOR UPDATE" }]} />,
  play: ({ c }) => <Playground c={c} commands={["pg_current_snapshot()", "REPEATABLE READ", "SERIALIZABLE"]} />,
  remember: ({ c }) => <Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "A query looks at a photo" }, { at: "m2", text: "Read committed: a photo per query" }, { at: "m3", text: "Repeatable read: one photo for all" }, { at: "m4", text: "A conflict? Start again" }]} />,
};
