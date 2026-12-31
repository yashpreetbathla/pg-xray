import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { duo } from "../../facts";
import { Meaning, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const [A, B] = [duo.call[0].out, duo.call[1].out];
const HELPERS = [
  { at: "b2", name: "WAL writer", job: "brings the notes to the disk", color: C.lemon, hair: "short" },
  { at: "b3", name: "checkpointer", job: "writes all changed pages", color: C.green, hair: "glasses" },
  { at: "b4", name: "background writer", job: "writes a few pages, all the time", color: C.blue, hair: "bun" },
  { at: "b5", name: "autovacuum launcher", job: "sends out the cleaner", color: C.orange, hair: "long" },
] as const;

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <Person x={360} y={330} s={0.8} hair="bun" mood="smile" at={c("o1", 0.3)} label="the cook" color={C.lemon} />
      <G o={[[c("o2"), 0.5]]}><Person x={760} y={330} s={0.8} hair="short" mood="smile" at={c("o1", 0.5)} label="one guest" /></G>
      {Array.from({ length: 24 }, (_, i) => <Person key={i} x={1040 + (i % 8) * 110} y={290 + Math.floor(i / 8) * 190} s={0.3} hair={(["short", "long", "bun", "glasses"] as const)[(i * 7) % 4]} at={c("o2", 0.2) + i * 0.07} color={C.gray} />)}
      <Write x={1430} y={860} size={42} anchor="middle" color={C.gray} at={c("o2", 0.7)}>and 76 more</Write>
      <Punch at={c("o3", 0.15)}>who does what?</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={124} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>Who works in there?</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.6)}>Postgres is a whole team</Write>
      <Words words={["Workers", "Helpers", "One kitchen"]} at={(i) => c("i2", 0.1) + i * 1} />
    </>
  ),
  worker: ({ c }) => (
    <>
      <Stroke d="M 960 190 L 958 830" color="#4A4A44" at={c.start + 0.2} />
      <Write x={480} y={190} size={36} anchor="middle" color={C.gray} at={c.start + 0.3}>outside</Write>
      <Write x={1440} y={190} size={36} anchor="middle" color={C.gray} at={c.start + 0.4}>inside Postgres</Write>
      <Person x={400} y={330} s={0.72} hair="long" mood="smile" at={c("a1", 0.05)} label="you" color={C.lemon} />
      <Stroke d="M 540 360 C 780 410 1060 410 1330 360" color={C.lemon} w={5} at={c("a1", 0.6)} dur={1.2} />
      <Write x={810} y={345} size={34} anchor="middle" color={C.lemon} at={c("a1", 0.8)}>connection</Write>
      <Person x={1470} y={330} s={0.72} hair="glasses" mood="smile" at={c("a2", 0.1)} label="only for you" color={C.lemon} />
      <G at={c("a3")} out={c("a4")}><Meaning y={930} at={c("a3", 0.4)} word="process">a program that is running right now</Meaning></G>
      <G at={c("a4")} out={c("a5")}><Meaning y={930} at={c("a4", 0.5)} word="backend">the worker behind the counter</Meaning></G>
      <G at={c("a5")}>
        <Person x={400} y={668} s={0.72} hair="short" at={c("a5", 0.02)} label="somebody else" color={C.blue} />
        <Stroke d="M 540 698 C 780 748 1060 748 1330 698" color={C.blue} w={5} at={c("a5", 0.3)} dur={0.8} />
        <Person x={1470} y={668} s={0.72} hair="short" mood="smile" at={c("a5", 0.6)} label="only for them" color={C.blue} />
      </G>
      <G at={c("a6")}>
        <Write x={1620} y={345} size={48} mono color={C.lemon} at={c("a6", 0.1)}>{A}</Write>
        <Write x={1620} y={683} size={48} mono color={C.blue} at={c("a6", 0.25)}>{B}</Write>
        <Punch at={c("a6", 0.4)} y={985}>every worker has a number</Punch>
      </G>
    </>
  ),
  helpers: ({ c }) => (
    <>
      <Title at={c("b1", 0.1)}>The helpers</Title>
      {HELPERS.map((h, i) => (
        <G key={h.name} o={i < 3 ? [[c(HELPERS[i + 1].at), 0.42], [c("b6"), 1]] : []}>
          <Person x={300 + (i % 2) * 840} y={360 + Math.floor(i / 2) * 310} s={0.62} hair={h.hair} mood="smile" at={c(h.at) - 0.2} color={h.color} />
          <Write x={440 + (i % 2) * 840} y={360 + Math.floor(i / 2) * 310} size={48} weight={650} color={h.color} at={c(h.at, 0.1)}>{h.name}</Write>
          <Write x={440 + (i % 2) * 840} y={416 + Math.floor(i / 2) * 310} size={33} color={C.gray} at={c(h.at, 0.4)}>{h.job}</Write>
        </G>
      ))}
      <Punch at={c("b6", 0.2)}>the whole team of a real server</Punch>
    </>
  ),
  kitchen: ({ c }) => (
    <>
      <Box x={600} y={250} w={720} h={420} r={20} at={c("c1", 0.2)} color={C.lemon} />
      <Write x={960} y={225} size={46} weight={650} anchor="middle" color={C.lemon} at={c("c1", 0.4)}>shared memory</Write>
      {Array.from({ length: 18 }, (_, i) => <Box key={i} x={650 + (i % 6) * 106} y={360 + Math.floor(i / 6) * 96} w={88} h={78} r={7} at={c("c2", 0.25) + i * 0.06} color={C.green} seed={i + 1} />)}
      <Write x={960} y={325} size={38} anchor="middle" color={C.green} at={c("c2", 0.45)}>shared buffers</Write>
      <G at={c("c2")} out={c("c3")}><Meaning y={930} at={c("c2", 0.7)} word="buffer">a spot for one page</Meaning></G>
      {[[330, 330, C.lemon], [330, 640, C.blue], [1590, 330, C.orange], [1590, 640, C.purple]].map(([x, y, color], i) => (
        <G key={i}>
          <Person x={x as number} y={y as number} s={0.55} hair={(["short", "long", "bun", "glasses"] as const)[i]} at={c("c1", 0.1) + i * 0.15} color={color as string} />
          <Box x={(x as number) + (i < 2 ? -210 : 120)} y={(y as number) + 10} w={90} h={76} r={7} at={c("c3", 0.3) + i * 0.2} color={color as string} seed={i + 4} />
        </G>
      ))}
      <G at={c("c3")} out={c("c4")}><Write x={960} y={860} size={42} anchor="middle" at={c("c3", 0.4)}>and everybody has a bit of their own, for sorting</Write></G>
      <Punch at={c("c4", 0.4)} y={860} color={C.red}>500 connections: 500 workers</Punch>
    </>
  ),
  q1: ({ c }) => (
    <>
      <Question c={c} n={1} of={2} ask="q1" think={5} q={["Your app opens 500 connections.", "Is that a good idea?"]} answers={[{ at: c("r1"), head: "Usually not", sub: "a server can only do a few things at once" }, { at: c("r2"), head: "Put a pooler in between", sub: "many guests share a few workers" }]} />
      <G at={c("r2")}>
        {[0, 1, 2, 3, 4].map((i) => <Arrow key={i} from={[1290, 560 + i * 56]} to={[1450, 660 + (i - 2) * 14]} color={C.gray} head={10} at={c("r2", 0.3) + i * 0.08} />)}
        <Label x={1460} y={610} w={180} h={100} size={34} color={C.lemon} at={c("r2", 0.35)}>pooler</Label>
        {[0, 1].map((i) => <Arrow key={i} from={[1650, 650 + i * 24]} to={[1780, 630 + i * 64]} color={C.lemon} head={10} at={c("r2", 0.6) + i * 0.1} />)}
      </G>
    </>
  ),
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["One worker crashes.", "What happens to the others?"]} answers={[{ at: c("s1"), head: "Everybody goes home, and it starts again", sub: "just to be safe" }, { at: c("s2"), head: "There may be a mess in the kitchen", sub: "what was committed is still there" }]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "One connection, one worker" }, { at: "m2", text: "Its name: backend. It's a process" }, { at: "m3", text: "Helpers write, and clean up" }, { at: "m4", text: "They all share the same memory" }]} /></G>
      <G at={c("m5")}>
        <Person x={560} y={430} s={0.95} hair="glasses" at={c("m5")} color={C.lemon} />
        <Person x={1360} y={430} s={0.95} hair="bun" at={c("m5", 0.1)} color={C.blue} />
        <Label x={790} y={440} w={340} h={120} at={c("m5", 0.35)}>one row</Label>
        <Arrow from={[690, 500]} to={[780, 500]} color={C.lemon} at={c("m5", 0.5)} />
        <Arrow from={[1230, 500]} to={[1140, 500]} color={C.blue} at={c("m5", 0.5)} />
      </G>
    </>
  ),
};
