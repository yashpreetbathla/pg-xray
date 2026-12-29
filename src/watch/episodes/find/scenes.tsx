import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { facts } from "../../facts";
import { Question, Remember, Words } from "../../parts";
import { n, PageBars, TreeSketch } from "../../PlanSketch";
import { pagesOf } from "../../probe";
import type { SceneDraw } from "../../types";

const { tree, plans } = facts;
const leaves = tree.steps.at(-1)!.pages;

const Shelf = ({ x, y, w, at, lit }: { x: number; y: number; w: number; at: number; lit?: number }) => (
  <G>
    <Stroke d={`M ${x} ${y + 96} Q ${x + w / 2} ${y + 92} ${x + w} ${y + 97}`} at={at} />
    {Array.from({ length: Math.floor(w / 30) }, (_, i) => <Stroke key={i} d={`M ${x + 14 + i * 30} ${y + 92} L ${x + 14 + i * 30 + ((i * 7) % 5) - 2} ${y + 20 + ((i * 13) % 26)}`} w={i === lit ? 9 : 5} color={i === lit ? C.lemon : "#5E5D56"} at={at + 0.1 + i * 0.012} dur={0.3} />)}
  </G>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.42]]}>
        <Person x={330} y={420} s={0.9} hair="short" mood="flat" at={0.3} />
        {[0, 1, 2, 3].map((i) => <Shelf key={i} x={650} y={210 + i * 130} w={1080} at={c("o1", 0.1) + i * 0.2} lit={i === 2 ? 23 : undefined} />)}
        <Arrow from={[650, 800]} to={[1730, 800]} color={C.red} at={c("o2", 0.2)} dur={2} />
        <Write x={1190} y={860} size={40} color={C.red} anchor="middle" at={c("o2", 0.6)}>all day</Write>
      </G>
      <Punch at={c("o3", 0.3)} y={985}>or ask three times</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={104} weight={750} anchor="middle" at={c.start + 0.2} dur={1}>How Postgres finds one row</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i2", 0.05)}>the B-tree, page by page</Write>
      <Words words={["The tree", "The jump", "The limits"]} at={(i) => c("i2", 0.4) + i * 0.7} />
    </>
  ),
  problem: ({ c }) => (
    <>
      <G o={[[c("p4"), 0.35]]}>
        <Write x={150} y={215} size={40} color={C.gray} at={c("p1")}>200,000 people on 1,274 pages</Write>
        {Array.from({ length: 48 }, (_, i) => {
          const x = 150 + (i % 16) * 101;
          const y = 250 + Math.floor(i / 16) * 100;
          const read = c("p3", 0.1) + i * 0.055;
          return (
            <G key={i}>
              <Box x={x} y={y} w={82} h={80} r={8} at={c("p1", 0.35) + i * 0.025} dur={0.3} color={C.gray} seed={i + 1} />
              <Box x={x} y={y} w={82} h={80} r={8} at={read} dur={0.2} color={i === 33 ? C.lemon : C.orange} seed={i + 1} />
            </G>
          );
        })}
        <Write x={1770} y={215} size={40} color={C.lemon} anchor="end" at={c("p2", 0.4)}>number 137,042?</Write>
      </G>
      <G at={c("p4")}>
        <Label x={260} y={640} w={620} h={120} at={c("p4")} color={C.green}>{`the sorted list: ${n(leaves)} pages`}</Label>
        <Arrow from={[1090, 700]} to={[900, 700]} color={C.lemon} at={c("p5", 0.35)} />
        <Label x={1110} y={640} w={520} h={120} at={c("p5", 0.4)} color={C.lemon}>a list of that list</Label>
      </G>
      <Punch at={c("p5", 0.6)}>make a list, of the list</Punch>
    </>
  ),
  tree: ({ c }) => (
    <>
      {[
        { y: 760, k: 11, name: "leaves", sub: "every id, with its address", at: c("t1", 0.25), color: C.bone },
        { y: 520, k: 3, name: "signposts", sub: "from here on, go there", at: c("t2"), color: C.blue },
        { y: 280, k: 1, name: "the root", sub: "every search starts here", at: c("t3", 0.2), color: C.lemon },
      ].map((l) => (
        <G key={l.name}>
          {Array.from({ length: l.k }, (_, i) => {
            const w = l.k === 11 ? 92 : 190;
            const x = 130 + ((i + 0.5) * 1260) / l.k - w / 2;
            return <Box key={i} x={x} y={l.y} w={w} h={96} r={9} at={l.at + i * 0.07} color={l.color} seed={i + l.k} />;
          })}
          <Write x={1460} y={l.y + 44} size={42} weight={650} color={l.color} at={l.at + 0.3}>{l.name}</Write>
          <Write x={1460} y={l.y + 88} size={30} color={C.gray} at={l.at + 0.7}>{l.sub}</Write>
        </G>
      ))}
      {[0, 1, 2].map((i) => <Arrow key={i} from={[760 + (i - 1) * 40, 382]} to={[130 + (i + 0.5) * 420, 512]} color={C.gray} at={c("t3", 0.45) + i * 0.12} head={12} />)}
      {Array.from({ length: 11 }, (_, i) => <Arrow key={i} from={[130 + (Math.min(2, Math.floor(i / 3.7)) + 0.5) * 420 + ((i % 4) - 1.5) * 26, 622]} to={[130 + ((i + 0.5) * 1260) / 11, 752]} color={C.gray} at={c("t2", 0.35) + i * 0.05} head={10} />)}
      <Write x={760} y={905} size={32} color={C.gray} anchor="middle" at={c("t1", 0.5)}>1, 2, 3, …  in order, from left to right</Write>
      <Punch at={c("t4", 0.2)} y={1000}>pick any id</Punch>
    </>
  ),
  jump: ({ c }) => (
    <>
      <G out={c("j2", 0.9)}>
        <TreeSketch path={tree} x={170} y={190} w={1560} stepAt={(i) => c("j1", [0.18, 0.36, 0.54, 0.76][i])} />
      </G>
      <G at={c("j3") - 0.3}>
        <PageBars x={260} y={360} w={1500} runs={[{ label: "by id", pages: pagesOf(plans.byId) }]} at={() => c("j3")} />
        <Write x={260} y={540} size={42} at={c("j3", 0.5)}>by name</Write>
        <Write x={590} y={540} size={42} color={C.red} at={c("j3", 0.7)}>no index</Write>
      </G>
      <Punch at={c("j4", 0.2)} y={820} size={64}>how many pages?</Punch>
    </>
  ),
  grow: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>It grows at the top</Title>
      <G out={c("g5")}>
        {[["1 level", "about 370 rows", "g2"], ["2 levels", "about 100,000", "g3"], ["3 levels", "about 30 million", "g4"], ["4 levels", "several billion", "g4"]].map(([a, b, l], i) => (
          <G key={a}>
            <Write x={360} y={360 + i * 140} size={52} weight={650} color={C.lemon} at={i === 3 ? c(l, 0.68) : i === 2 ? c(l) : c(l, 0.25)}>{a}</Write>
            <Stroke d={`M 640 ${344 + i * 140} L ${640 + [40, 170, 520, 900][i]} ${343 + i * 140}`} w={16} color={C.green} at={i === 3 ? c(l, 0.75) : i === 2 ? c(l, 0.2) : c(l, 0.5)} />
            <Write x={670 + [40, 170, 520, 900][i] - (i === 3 ? 420 : 0)} y={i === 3 ? 418 + i * 140 : 360 + i * 140} size={42} at={i === 3 ? c(l, 0.8) : i === 2 ? c(l, 0.3) : c(l, 0.6)}>{b}</Write>
          </G>
        ))}
      </G>
      <G at={c("g5")}>
        <Label x={810} y={300} w={300} h={110} at={c("g5", 0.66)} color={C.lemon}>new root</Label>
        <Arrow from={[900, 418]} to={[640, 520]} color={C.lemon} at={c("g5", 0.8)} />
        <Arrow from={[1020, 418]} to={[1280, 520]} color={C.lemon} at={c("g5", 0.85)} />
        <G out={c("g5", 0.3)}><Label x={810} y={530} w={300} h={110} at={c("g5")} color={C.red}>full</Label></G>
        <G at={c("g5", 0.3)}>
          <Label x={480} y={530} w={300} h={110} at={c("g5", 0.3)}>one half</Label>
          <Label x={1140} y={530} w={300} h={110} at={c("g5", 0.34)}>other half</Label>
        </G>
      </G>
      <Punch at={c("g6", 0.35)} y={860}>every leaf is the same distance away</Punch>
    </>
  ),
  limits: ({ c }) => (
    <>
      <G out={c("l4") - 0.1}>
        <Title at={c.start + 0.1}>Does the question fit the order?</Title>
        <Box x={560} y={290} w={800} h={520} at={c("l2")} />
        {[["Byron", "Ada"], ["Hopper", "Grace"], ["Lovelace", "Ada"], ["Perlman", "Radia"], ["Yonath", "Ada"]].map(([a, b], i) => (
          <G key={a}>
            <Write x={620} y={375 + i * 88} size={46} at={c("l2", 0.25) + i * 0.15}>{a}</Write>
            <Write x={1010} y={375 + i * 88} size={46} color={b === "Ada" ? C.lemon : C.gray} at={c("l2", 0.65) + i * 0.15}>{b}</Write>
          </G>
        ))}
        <Write x={620} y={272} size={32} color={C.gray} at={c("l2", 0.3)}>sorted by last name</Write>
        <Punch at={c("l3")} y={930} color={C.red}>read the whole book</Punch>
      </G>
      <G at={c("l4")}>
        <Label x={260} y={330} w={560} h={130} at={c("l4", 0.15)} color={C.green}>index on name</Label>
        <Write x={540} y={540} size={40} color={C.gray} anchor="middle" at={c("l4", 0.3)}>Ada, Barbara, Ken, …</Write>
        <Label x={1100} y={330} w={560} h={130} at={c("l4", 0.55)} color={C.orange} mono size={36}>lower(name) = 'ada'</Label>
        <Write x={1380} y={540} size={40} color={C.gray} anchor="middle" at={c("l4", 0.75)}>ada, barbara, ken, …</Write>
        <Write x={960} y={415} size={70} color={C.red} anchor="middle" at={c("l5", 0.2)}>≠</Write>
      </G>
      <Punch at={c("l5", 0.55)} y={820}>will it use the index?</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["An index on (last name, first name).", "Does it help to find every Ada?"]} answers={[{ at: c("r1"), head: "Not much", sub: "it's sorted by last name first" }, { at: c("r2"), head: "Postgres 18 can skip", sub: "good if there are only a few last names" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["You ask for half of the table.", "Should Postgres use the index?"]} answers={[{ at: c("s1"), head: "Usually not", sub: "that's 100,000 jumps" }, { at: c("s2"), head: "Read everything once", sub: "from start to end is cheaper" }]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "A sorted list, with signposts above it" }, { at: "m2", text: "Every search starts at the root" }, { at: "m3", text: "Three levels are enough for millions" }, { at: "m4", text: "The question has to fit the order" }]} /></G>
      <G at={c("m5")}>
        <Person x={620} y={420} s={1} hair="long" mood="smile" at={c("m5")} />
        <Label x={900} y={430} w={480} h={150} size={60} color={C.lemon} at={c("m5", 0.25)}>UPDATE</Label>
        <Write x={1140} y={670} size={40} color={C.gray} anchor="middle" at={c("m5", 0.5)}>and something strange</Write>
      </G>
    </>
  ),
};
