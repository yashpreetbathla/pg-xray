import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const Desk = ({ x, y, w, at }: { x: number; y: number; w: number; at: number }) => (
  <>
    <Stroke d={`M ${x} ${y} Q ${x + w / 2} ${y - 4} ${x + w} ${y + 1}`} w={6} at={at} />
    <Stroke d={`M ${x + 40} ${y + 6} L ${x + 34} ${y + 150}`} at={at + 0.3} />
    <Stroke d={`M ${x + w - 40} ${y + 6} L ${x + w - 34} ${y + 150}`} at={at + 0.3} />
  </>
);
const Shelf = ({ x, y, at }: { x: number; y: number; at: number }) => (
  <>
    <Box x={x} y={y} w={520} h={560} at={at} color={C.gray} />
    {[0, 1, 2].map((r) => <Stroke key={r} d={`M ${x + 6} ${y + 140 * (r + 1)} L ${x + 514} ${y + 140 * (r + 1)}`} color={C.gray} at={at + 0.2} />)}
    {Array.from({ length: 24 }, (_, i) => <Box key={i} x={x + 24 + (i % 6) * 80} y={y + 34 + Math.floor(i / 6) * 140} w={62} h={92} r={6} color="#6E6D65" at={at + 0.3 + i * 0.02} dur={0.3} seed={i + 1} />)}
  </>
);
const Page = ({ x, y, at, out, name, count, countAt, color = C.bone }: { x: number; y: number; at: number; out?: number; name?: string; count?: string; countAt?: number; color?: string }) => (
  <G out={out}>
    <Box x={x} y={y} w={120} h={150} r={9} at={at} color={color} fill="#000" />
    {name ? <Write x={x + 60} y={y + 54} size={27} anchor="middle" color={color} at={at + 0.2}>{name}</Write> : null}
    {count ? <Write key={count} x={x + 60} y={y + 118} size={50} weight={700} anchor="middle" color={C.lemon} at={countAt ?? at}>{count}</Write> : null}
  </G>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.42]]}>
        <Person x={380} y={400} s={0.95} hair="glasses" mood="flat" at={0.3} />
        <Write x={650} y={400} size={44} mono at={c("o1", 0.1)} dur={0.9}>SELECT …</Write>
        <Stroke d="M 960 386 L 1660 385" w={22} color={C.orange} at={c("o1", 0.45)} dur={1.6} />
        <Write x={1690} y={400} size={44} color={C.orange} at={c("o1", 0.8)}>2 s</Write>
        <Write x={650} y={560} size={44} mono at={c("o2", 0.05)} dur={0.9}>SELECT …</Write>
        <Stroke d="M 960 546 L 975 546" w={22} color={C.green} at={c("o2", 0.6)} dur={0.2} />
        <Write x={1010} y={560} size={44} color={C.green} at={c("o2", 0.65)}>at once</Write>
      </G>
      <Punch at={c("o3", 0.4)} y={860}>why?</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={118} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>The desk and the shelf</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i2")}>shared buffers: the memory of Postgres</Write>
      <Words words={["What's on it", "Who leaves", "What's dirty"]} at={(i) => c("i3", i * 0.3)} />
    </>
  ),
  desk: ({ c }) => (
    <>
      <G o={[[c("d3"), 0.42], [c("d4"), 1]]}>
        <Shelf x={1240} y={210} at={c("d1", 0.55)} />
        <Write x={1500} y={830} size={42} anchor="middle" at={c("d2")}>the disk</Write>
        <Write x={1500} y={882} size={34} color={C.gray} anchor="middle" at={c("d2", 0.5)}>everything, but slow</Write>
      </G>
      <G>
        <Desk x={170} y={600} w={720} at={c("d1", 0.2)} />
        <Page x={250} y={440} at={c("d3", 0.1)} />
        <Page x={410} y={440} at={c("d3", 0.2)} />
        <Write x={530} y={830} size={42} anchor="middle" color={C.lemon} at={c("d3")}>memory</Write>
        <Write x={530} y={882} size={34} color={C.gray} anchor="middle" at={c("d3", 0.6)}>small, but fast</Write>
      </G>
      <G at={c("d4")}>
        <Arrow from={[1230, 420]} to={[720, 500]} bend={50} color={C.lemon} at={c("d4", 0.5)} dur={0.9} />
        <Page x={570} y={440} at={c("d4", 0.75)} color={C.lemon} />
      </G>
      <Punch at={c("d4", 0.75)} y={1000}>every page has to be on the desk first</Punch>
    </>
  ),
  full: ({ c }) => {
    const pages: [string, string, string, string][] = [["users", "5", "4", "3"], ["index", "5", "4", "3"], ["old", "1", "0", ""], ["orders", "3", "2", "1"], ["report", "2", "1", "0"], ["cities", "4", "3", "2"]];
    return (
      <>
        <Title at={c.start + 0.1}>Who has to leave?</Title>
        {pages.map(([name, a, b, d], i) => {
          const an = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const x = 700 + Math.cos(an) * 330 - 60;
          const y = 585 + Math.sin(an) * 262 - 75;
          const first = c("f4", 0.4) + i * 0.4;
          const gone = i === 2 ? c("f5", 0.4) : undefined;
          return (
            <G key={name}>
              <Page x={x} y={y} at={c("f1") + i * 0.12} name={name} out={gone} color={i === 2 ? C.orange : C.bone} />
              <G at={c("f3")} out={first}><Write x={x + 60} y={y + 118} size={50} weight={700} anchor="middle" color={C.lemon} at={c("f3", 0.2) + i * 0.1}>{a}</Write></G>
              <G at={first} out={gone ?? c("f6", 0.2) + i * 0.1}><Write x={x + 60} y={y + 118} size={50} weight={700} anchor="middle" color={b === "0" ? C.red : C.lemon} at={first}>{b}</Write></G>
              {d ? <G at={c("f6", 0.2) + i * 0.1}><Write x={x + 60} y={y + 118} size={50} weight={700} anchor="middle" color={d === "0" ? C.red : C.lemon} at={c("f6", 0.2) + i * 0.1}>{d}</Write></G> : null}
            </G>
          );
        })}
        {pages.map((_, i) => {
          const an = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const first = c("f4", 0.4) + i * 0.4;
          return <G key={i} at={first} out={first + 0.42}><Arrow from={[700, 585]} to={[700 + Math.cos(an) * 190, 585 + Math.sin(an) * 150]} color={C.lemon} at={first - 0.1} dur={0.15} /></G>;
        })}
        <G at={c("f3")} o={[[c("f4"), 0.42]]}>
          <Write x={1230} y={440} size={46} weight={650} color={C.lemon} at={c("f3")}>a counter, up to 5</Write>
          <Write x={1230} y={494} size={36} color={C.gray} at={c("f3", 0.4)}>one more for every use</Write>
        </G>
        <G at={c("f4")} o={[[c("f6"), 0.42]]}>
          <Write x={1230} y={610} size={46} weight={650} at={c("f4")}>the hand takes one away</Write>
          <Write x={1230} y={664} size={36} color={C.red} at={c("f5", 0.3)}>zero? you have to go</Write>
        </G>
        <Punch at={c("f6")} y={1035}>popular pages survive</Punch>
      </>
    );
  },
  changed: ({ c }) => (
    <>
      <Desk x={250} y={480} w={620} at={c.start} />
      <Write x={560} y={250} size={38} color={C.gray} anchor="middle" at={c.start + 0.2}>the desk</Write>
      <Box x={1230} y={300} w={420} h={330} color={C.gray} at={c.start} />
      <Write x={1440} y={250} size={38} color={C.gray} anchor="middle" at={c.start + 0.2}>the shelf</Write>
      <G out={c("c2")}><Page x={500} y={320} at={c.start + 0.4} name="ada 10" /></G>
      <G at={c("c2")} out={c("c4", 0.75)}><Page x={500} y={320} at={c("c2")} name="ada 11" color={C.orange} /></G>
      <G at={c("c4", 0.75)}><Page x={500} y={320} at={c("c4", 0.75)} name="ada 11" color={C.green} /></G>
      <G out={c("c4", 0.7)}><Page x={1380} y={390} at={c.start + 0.5} name="ada 10" /></G>
      <G at={c("c4", 0.7)}><Page x={1380} y={390} at={c("c4", 0.7)} name="ada 11" color={C.green} /></G>
      <G at={c("c2", 0.7)} out={c("c4", 0.75)}><Write x={650} y={370} size={40} color={C.orange} at={c("c2", 0.75)}>dirty</Write></G>
      <G at={c("c3")} o={[[c("c4"), 0.42]]}>
        <Label x={250} y={720} w={560} h={96} color={C.lemon} at={c("c3", 0.4)} size={38}>the note is already safe</Label>
      </G>
      <G at={c("c4")}>
        <Arrow from={[880, 420]} to={[1215, 440]} color={C.green} at={c("c4", 0.15)} />
        {["checkpoint", "background writer", "your own query"].map((w, i) => <Write key={w} x={1050} y={730 + i * 64} size={42} color={i === 2 ? C.red : C.bone} at={i === 2 ? c("c5", 0.35) : c("c4", 0.4 + i * 0.3)}>{w}</Write>)}
      </G>
      <Punch at={c("c6", 0.4)} y={1010}>count the dirty pages</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={3} ask="q1" think={5} q={["Give all the memory of the server", "to shared buffers?"]} answers={[{ at: c("r1"), head: "No. Start with a quarter", sub: "shared_buffers = 25% of the memory" }, { at: c("r2"), head: "Others need memory, too", sub: "the operating system, and every sort and join" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={3} ask="q2" think={5} q={["The plan says “read”.", "Was the disk used?"]} answers={[{ at: c("s1"), head: "Not always", sub: "it only means: not on Postgres's desk" }, { at: c("s2"), head: "The system may still have it", sub: "then it comes from memory, too" }]} />,
  q3: ({ c }) => <Question c={c} n={3} of={3} ask="q3" think={5} q={["You read one huge table.", "Is everything else pushed off?"]} answers={[{ at: c("k1"), head: "No, only a small corner is used", sub: "a small ring of pages, used again and again" }, { at: c("k2"), head: "The popular pages can stay", sub: "that's the whole point of it" }]} />,
  play: ({ c }) => <Playground c={c} commands={["shared_buffers", "pg_buffercache", "CHECKPOINT;"]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "Every page has to be on the desk first" }, { at: "m2", text: "Popular pages stay, others leave" }, { at: "m3", text: "Changed, but not written: dirty" }, { at: "m4", text: "First run reads, second run finds" }]} /></G>
      <G at={c("m5")}>
        <Person x={660} y={430} s={0.95} hair="long" mood="smile" at={c("m5")} />
        <Person x={1260} y={430} s={0.95} hair="short" mood="smile" at={c("m5", 0.5)} color={C.lemon} />
      </G>
    </>
  ),
};
