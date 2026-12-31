import { Arrow, C, G, Label, Punch, Stroke, Title, Write, easeInOut, prog, useT } from "../../ink";
import { facts } from "../../facts";
import { PageSketch } from "../../PageSketch";
import { Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const R = 290;
const on = (deg: number, r = R): [number, number] => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
const arc = (a: number, b: number, r = R) => {
  const [x1, y1] = on(a, r);
  const [x2, y2] = on(b, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${x2} ${y2}`;
};

/** All the numbers there are. You are at `you` degrees; half a turn back is the past. */
function Circle({ x, y, at, halvesAt, you, row }: { x: number; y: number; at: number; halvesAt: number; you: [time: number, deg: number][]; row?: { deg: number; at: number; name: string } }) {
  const t = useT();
  let deg = you[0][1];
  for (let i = 1; i < you.length; i++) deg = deg + (you[i][1] - deg) * easeInOut(prog(t, you[i - 1][0], you[i][0] - you[i - 1][0]));
  const [px, py] = on(deg);
  const seen = row ? (deg - row.deg + 720) % 360 < 180 : true;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Stroke d={arc(0, 179.9)} color={C.gray} at={at} dur={0.8} />
      <Stroke d={arc(180, 359.9)} color={C.gray} at={at + 0.3} dur={0.8} />
      <G at={halvesAt}>
        <Stroke d={arc(deg - 179, deg - 6, R - 26)} color={C.green} w={12} at={halvesAt} dur={0.8} />
        <Stroke d={arc(deg + 6, deg + 179, R - 26)} color={C.red} w={12} at={halvesAt + 0.7} dur={0.8} />
        <Write x={on(deg - 90, 150)[0]} y={on(deg - 90, 150)[1] + 14} size={40} color={C.green} anchor="middle" at={halvesAt + 0.3}>past</Write>
        <Write x={on(deg + 90, 150)[0]} y={on(deg + 90, 150)[1] + 14} size={40} color={C.red} anchor="middle" at={halvesAt + 1}>future</Write>
      </G>
      <G at={at + 0.8}>
        <circle cx={px} cy={py} r={20} fill={C.lemon} />
        <Write x={on(deg, R + 66)[0]} y={on(deg, R + 66)[1] + 14} size={44} weight={650} color={C.lemon} anchor="middle" at={at + 0.9}>you</Write>
      </G>
      {row ? (
        <G at={row.at}>
          <circle cx={on(row.deg)[0]} cy={on(row.deg)[1]} r={16} fill={seen ? C.bone : C.red} />
          <Write x={on(row.deg, R + 74)[0]} y={on(row.deg, R + 74)[1] + 14} size={40} color={seen ? C.bone : C.red} anchor="middle" at={row.at}>{row.name}</Write>
        </G>
      ) : null}
    </g>
  );
}

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o4"), 0.42]]}>
        {["662", "663", "664", "665", "…"].map((v, i) => <Label key={v} x={280 + i * 280} y={260} w={220} h={120} size={52} at={c("o1", 0.3) + i * 0.25} color={i < 4 ? C.bone : C.gray}>{v}</Label>)}
        <Write x={960} y={540} size={84} weight={700} color={C.lemon} anchor="middle" at={c("o2")}>4,294,967,296</Write>
        <Write x={960} y={610} size={40} color={C.gray} anchor="middle" at={c("o2", 0.5)}>that's all there are</Write>
        <Write x={960} y={730} size={46} color={C.orange} anchor="middle" at={c("o3", 0.2)}>2,000 per second: used up in 25 days</Write>
      </G>
      <Punch at={c("o4")} y={900}>and then?</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={118} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>Running out of numbers</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i2")}>transaction id wraparound</Write>
      <Words words={["The circle", "The danger", "The trick"]} at={(i) => c("i3", i * 0.3)} />
    </>
  ),
  circle: ({ c }) => (
    <>
      <Circle x={640} y={590} at={c("c1", 0.4)} halvesAt={c("c2", 0.2)} you={[[c("c4"), 0], [c("c4") + 2.6, 40]]} row={{ deg: -60, at: c("c3"), name: "ada" }} />
      <G at={c("c2")} o={[[c("c3"), 0.42]]}>
        <Write x={1180} y={400} size={44} color={C.green} at={c("c2", 0.25)}>2 billion behind you</Write>
        <Write x={1180} y={470} size={44} color={C.red} at={c("c2", 0.65)}>2 billion in front of you</Write>
      </G>
      <G at={c("c3")}>
        <Write x={1180} y={590} size={44} at={c("c3", 0.2)}>in my past?</Write>
        <Write x={1180} y={650} size={44} color={C.lemon} at={c("c3", 0.7)}>then I can see it</Write>
      </G>
      <Write x={1180} y={770} size={44} color={C.lemon} at={c("c4", 0.2)}>every new number: one step</Write>
      <Punch at={c("c5")} y={1040} size={50}>every row gets older</Punch>
    </>
  ),
  danger: ({ c }) => (
    <>
      <Circle x={640} y={590} at={c.start - 2} halvesAt={c.start - 3} you={[[c("d1"), 60], [c("d1") + 2.5, 110], [c("d2", 0.2), 110], [c("d2", 0.2) + 1.6, 135]]} row={{ deg: -60, at: c("d1", 0.1), name: "ada" }} />
      <G at={c("d2", 0.5)} o={[[c("d4"), 0.42]]}>
        <Write x={1180} y={400} size={46} color={C.red} at={c("d2", 0.6)}>now it's in your future</Write>
        <Write x={1180} y={470} size={40} color={C.gray} at={c("d3", 0.45)}>still on the page,</Write>
        <Write x={1180} y={522} size={40} color={C.gray} at={c("d3", 0.75)}>but you can't see it</Write>
      </G>
      <G at={c("d4")}>
        <Label x={1180} y={620} w={520} h={120} color={C.orange} at={c("d4", 0.35)}>no new numbers</Label>
        <Write x={1180} y={810} size={42} color={C.green} at={c("d5")}>reading works</Write>
        <Write x={1180} y={866} size={42} color={C.red} at={c("d5", 0.45)}>changing doesn't</Write>
      </G>
    </>
  ),
  freeze: ({ c }) => (
    <>
      <PageSketch x={250} y={200} w={1140} h={660} from={facts.freeze.before.page} to={facts.freeze.after.page} frameAt={c.start} cue={{ settle: c("f2"), row: c("f2"), xmax: c("f2", 0.4), next: c("f2") }} />
      <Write x={1480} y={430} size={42} at={c("f1", 0.4)}>everybody sees it</Write>
      <Write x={1480} y={484} size={34} color={C.gray} at={c("f1", 0.7)}>the writer is forgotten</Write>
      <Write x={1480} y={620} size={56} weight={700} color={C.blue} at={c("f2", 0.4)}>frozen</Write>
      <Write x={1480} y={674} size={36} color={C.gray} at={c("f2", 0.75)}>older than everything</Write>
      <Punch at={c("f3", 0.4)} y={970}>now the circle can turn</Punch>
    </>
  ),
  watch: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>The number to watch</Title>
      <Arrow from={[220, 560]} to={[1740, 560]} color={C.gray} at={c("w1", 0.2)} dur={1} />
      <Write x={220} y={630} size={34} color={C.gray} at={c("w1", 0.4)}>age 0</Write>
      <Stroke d="M 230 540 L 370 540" w={26} color={C.green} at={c("w1", 0.5)} />
      <Stroke d="M 375 490 L 376 620" w={6} color={C.lemon} at={c("w2", 0.1)} />
      <Write x={400} y={470} size={40} color={C.lemon} at={c("w2", 0.15)}>200 million: autovacuum comes</Write>
      <Stroke d="M 384 540 L 1500 540" w={26} color={C.orange} at={c("w3", 0.55)} dur={2} />
      <Write x={960} y={680} size={40} color={C.orange} anchor="middle" at={c("w3", 0.35)}>something is in the way</Write>
      <Stroke d="M 1610 470 L 1611 640" w={8} color={C.red} at={c("w1", 0.3)} />
      <Write x={1610} y={440} size={40} color={C.red} anchor="middle" at={c("w1", 0.35)}>2 billion: stop</Write>
      <Write x={960} y={850} size={48} mono color={C.lemon} anchor="middle" at={c("w4", 0.3)}>age(datfrozenxid)</Write>
      <Punch at={c("w4", 0.6)} y={960}>how old is the oldest one?</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["You only read.", "Does that use up a number?"]} answers={[{ at: c("a1"), head: "No", sub: "you get one when you change something" }, { at: c("a2"), head: "So a busy server ages fast", sub: "and a quiet one slowly" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Your server accepts no more changes:", "the numbers are running out. What now?"]} answers={[{ at: c("b1"), head: "Don't panic", sub: "your data is safe, and you can read it" }, { at: c("b2"), head: "Find what's in the way", sub: "old transactions, forgotten replication slots" }, { at: c("b3"), head: "A normal VACUUM, oldest tables first", sub: "not VACUUM FULL" }]} />,
  play: ({ c }) => <Playground c={c} commands={["pg_current_xact_id()", "VACUUM (FREEZE) users;", "age(relfrozenxid)"]} />,
  remember: ({ c }) => <Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "The numbers go around in a circle" }, { at: "m2", text: "Too old means: in the future" }, { at: "m3", text: "Frozen rows are safe, for good" }, { at: "m4", text: "Watch age(datfrozenxid)" }]} />,
};
