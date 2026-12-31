import { Arrow, Box, C, G, Move, Person, Punch, Stroke, Write } from "../../ink";
import { Meaning, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

/** covers the pole behind it */
const Board = ({ d, at }: { d: string; at: number }) => <G at={at}><path d={d} fill="#000" /></G>;

/** A wooden signpost with two arms. */
export const Post = ({ x, y, at, left, right }: { x: number; y: number; at: number; left: string; right: string }) => (
  <G>
    <Stroke d={`M ${x - 8} ${y} L ${x - 10} ${y + 460} M ${x + 8} ${y} L ${x + 10} ${y + 460}`} at={at} />
    <Board d={`M ${x + 20} ${y + 40} L ${x - 230} ${y + 40} L ${x - 280} ${y + 85} L ${x - 230} ${y + 130} L ${x + 20} ${y + 130} Z`} at={at + 0.4} />
    <Stroke d={`M ${x + 20} ${y + 40} L ${x - 230} ${y + 40} L ${x - 280} ${y + 85} L ${x - 230} ${y + 130} L ${x + 20} ${y + 130} Z`} color={C.blue} at={at + 0.4} />
    <Write x={x - 118} y={y + 102} size={48} anchor="middle" color={C.blue} at={at + 0.8}>{left}</Write>
    <Board d={`M ${x - 20} ${y + 170} L ${x + 230} ${y + 170} L ${x + 280} ${y + 215} L ${x + 230} ${y + 260} L ${x - 20} ${y + 260} Z`} at={at + 1.2} />
    <Stroke d={`M ${x - 20} ${y + 170} L ${x + 230} ${y + 170} L ${x + 280} ${y + 215} L ${x + 230} ${y + 260} L ${x - 20} ${y + 260} Z`} color={C.lemon} at={at + 1.2} />
    <Write x={x + 118} y={y + 232} size={48} anchor="middle" color={C.lemon} at={at + 1.6}>{right}</Write>
  </G>
);

const NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const MIXED = [6, 2, 9, 4, 7, 1, 8, 3, 5];
/** left edge of number k when they lie in order, with a gap after every third */
const spot = (k: number) => 236 + (k - 1) * 150 + Math.floor((k - 1) / 3) * 60;
const LW = 474;
const leafX = (i: number) => 212 + i * 510;

/** Three leaves with nine numbers, as they are once the first scene has built them. */
const Leaves = ({ y, at = -9, lit, dim, addresses }: { y: number; at?: number; lit?: { k: number; at: number }; dim?: { leaf: number[]; at: number }; addresses?: boolean }) => (
  <>
    {[0, 1, 2].map((i) => (
      <G key={i} o={dim?.leaf.includes(i) ? [[dim.at, 0.3]] : []}>
        <Box x={leafX(i)} y={y} w={LW} h={170} at={at + i * 0.15} color={C.gray} seed={i + 1} />
        {[1, 2, 3].map((j) => {
          const k = i * 3 + j;
          return (
            <G key={k}>
              <Box x={spot(k)} y={y + 24} w={126} h={74} r={9} at={at + 0.3 + k * 0.05} seed={k} />
              <Write x={spot(k) + 63} y={y + 76} size={46} anchor="middle" at={at + 0.4 + k * 0.05}>{String(k)}</Write>
              {addresses ? <Write x={spot(k) + 63} y={y + 140} size={28} anchor="middle" color={C.gray} at={at + 0.5 + k * 0.05}>{`(0,${k})`}</Write> : null}
              {lit?.k === k ? <><Box x={spot(k)} y={y + 24} w={126} h={74} r={9} at={lit.at} color={C.lemon} seed={k} /><Write x={spot(k) + 63} y={y + 76} size={46} anchor="middle" color={C.lemon} at={lit.at}>{String(k)}</Write></> : null}
            </G>
          );
        })}
      </G>
    ))}
  </>
);

/** The page above the leaves: one sign for each of them. */
const Signs = ({ y, at, frameAt, arrows = true, leafY }: { y: number; at: (i: number) => number; frameAt: number; arrows?: boolean; leafY: number }) => (
  <>
    <Box x={340} y={y} w={1240} h={130} at={frameAt} color={C.blue} />
    {[1, 4, 7].map((k, i) => (
      <G key={k}>
        <Write x={550 + i * 410} y={y + 80} size={44} weight={650} anchor="middle" color={C.blue} at={at(i)}>{`from ${k} on ↓`}</Write>
        {i ? <Stroke d={`M ${345 + i * 410} ${y + 24} L ${345 + i * 410} ${y + 106}`} color="#3F6480" at={at(i) - 0.2} dur={0.3} /> : null}
        {arrows ? <Arrow from={[550 + i * 410, y + 138]} to={[leafX(i) + LW / 2, leafY - 10]} color={C.blue} at={at(i) + 0.7} /> : null}
      </G>
    ))}
  </>
);

const Node = ({ x, y, w, h = 90, at, color, seed, text, size = 38 }: { x: number; y: number; w: number; h?: number; at: number; color: string; seed: number; text?: string; size?: number }) => (
  <>
    <Box x={x - w / 2} y={y} w={w} h={h} r={9} at={at} color={color} seed={seed} />
    {text ? <Write x={x} y={y + h / 2 + size * 0.34} size={size} anchor="middle" at={at + 0.3} color={color}>{text}</Write> : null}
  </>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <Person x={430} y={430} s={0.95} hair="short" mood="flat" at={0.4} />
      <Stroke d="M 330 900 Q 700 860 960 880 Q 1240 900 1420 760 Q 1500 700 1660 690" color={C.gray} at={c("o1", 0.3)} dur={1.6} />
      <Stroke d="M 960 880 Q 1200 890 1380 930 Q 1520 960 1720 950" color={C.gray} at={c("o1", 0.65)} dur={1.2} />
      <Post x={1060} y={330} at={c("o2", 0.05)} left="lake" right="village" />
      <Punch at={c("o3", 0.4)} y={1010}>you know which way to go</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={124} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>What is a signpost?</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.65)}>it only tells you where to go next</Write>
      <Words words={["Leaf", "Sign", "Root"]} at={(i) => c("i2", 0.3) + i * 0.9} />
    </>
  ),
  leaf: ({ c }) => (
    <>
      {NUMS.map((k) => {
        const from = MIXED.indexOf(k);
        const t = c("a2", 0.25) + k * 0.12;
        return (
          <Move key={k} k={[[t, 236 + from * 165 - spot(k), (from % 3) * 34 - 30], [t + 1.1, 0, 0]]}>
            <Box x={spot(k)} y={444} w={126} h={74} r={9} at={c("a1", 0.05) + from * 0.16} seed={k} />
            <Write x={spot(k) + 63} y={496} size={46} anchor="middle" at={c("a1", 0.12) + from * 0.16}>{String(k)}</Write>
          </Move>
        );
      })}
      <G at={c("a2")} out={c("a3")}><Punch at={c("a2", 0.55)} y={720} color={C.bone}>always sorted, from small to big</Punch></G>
      {NUMS.map((k) => <Write key={k} x={spot(k) + 63} y={560} size={28} anchor="middle" color={C.blue} at={c("a3", 0.15) + k * 0.18}>{`(0,${k})`}</Write>)}
      <G at={c("a3")} out={c("a4")}><Write x={960} y={720} size={44} anchor="middle" color={C.blue} at={c("a3", 0.5)}>page 0, slot 1, 2, 3, …</Write></G>
      <G at={c("a4")} out={c("a5")}>
        <Box x={spot(1) - 12} y={432} w={150} h={146} r={12} at={c("a4", 0.15)} color={C.lemon} />
        <Meaning y={700} at={c("a4", 0.25)} word="entry">a number, with its address</Meaning>
        <Meaning y={780} at={c("a4", 0.72)} word="key">the number that we sort by</Meaning>
      </G>
      {[0, 1, 2].map((i) => (
        <G key={i}>
          <Box x={leafX(i)} y={410} w={LW} h={180} at={c("a5", 0.6) + i * 0.4} color={C.lemon} seed={i + 1} />
          <Write x={leafX(i) + LW / 2} y={390} size={34} anchor="middle" color={C.gray} at={c("a5", 0.7) + i * 0.4}>{`page ${i + 1}`}</Write>
          <Write x={leafX(i) + LW / 2} y={650} size={44} weight={650} anchor="middle" color={C.lemon} at={c("a6", 0.12) + i * 0.2}>leaf</Write>
        </G>
      ))}
      <Punch at={c("a6", 0.5)} y={820}>a page, with a piece of the sorted list</Punch>
    </>
  ),
  sign: ({ c }) => (
    <>
      <Leaves y={700} at={c.start - 1} />
      <G at={c("b1")} out={c("b3")}>
        <Write x={960} y={330} size={110} weight={700} anchor="middle" color={C.lemon} at={c("b1", 0.2)}>6 ?</Write>
        <G at={c("b2")}>
          {[0, 1, 2].map((i) => <Arrow key={i} from={[960 + (i - 1) * 60, 370]} to={[leafX(i) + LW / 2, 680]} color={C.red} at={c("b2", 0.15) + i * 0.4} />)}
          <Write x={1130} y={310} size={42} color={C.red} at={c("b2", 0.6)}>look at all of them? too slow</Write>
        </G>
      </G>
      <G at={c("b3")}>
        <Write x={960} y={250} size={40} anchor="middle" color={C.gray} at={c("b3", 0.2)}>one more page, on top</Write>
        <Signs y={290} frameAt={c("b3", 0.15)} leafY={700} at={(i) => c(["b4", "b5", "b6"][i], 0.05)} />
      </G>
      <Punch at={c("b7", 0.45)}>signpost: a number, and a page to go to</Punch>
    </>
  ),
  use: ({ c }) => (
    <>
      <Leaves y={690} at={c.start - 1} addresses lit={{ k: 6, at: c("c6", 0.1) }} dim={{ leaf: [0, 2], at: c("c5", 0.6) }} />
      <Signs y={360} frameAt={c.start - 1} leafY={690} at={() => c.start - 1} arrows={false} />
      <Write x={210} y={250} size={54} weight={700} color={C.lemon} at={c("c1", 0.3)}>looking for: 6</Write>
      {[["c2", "good", C.green], ["c3", "still good", C.green], ["c4", "too far", C.red]].map(([l, say, color], i) => (
        <G key={l} o={i < 2 ? [[c(["c3", "c5"][i]), i ? 1 : 0.4]] : [[c("c5", 0.2), 0.4]]}>
          <Box x={352 + i * 410} y={372} w={396} h={106} r={11} at={c(l, 0.02)} color={color} seed={i + 9} />
          <Write x={550 + i * 410} y={335} size={42} weight={650} anchor="middle" color={color} at={c(l, 0.55)}>{say}</Write>
        </G>
      ))}
      <Arrow from={[960, 498]} to={[leafX(1) + LW / 2, 678]} color={C.lemon} at={c("c5", 0.6)} dur={0.9} />
      <Write x={1000} y={600} size={38} color={C.lemon} at={c("c5", 0.35)}>the last one that isn't too big</Write>
      <Punch at={c("c6", 0.3)} y={960}>6 is on page 0, in slot 6</Punch>
    </>
  ),
  root: ({ c }) => {
    const mid = [420, 760, 1100];
    const leaf = (i: number) => 250 + i * 128;
    const deep = c("e3", 0.45);
    return (
      <>
        <G out={deep - 0.2}>
          <Node x={760} y={300} w={320} at={c.start - 0.5} color={C.lemon} seed={1} text="1    4    7" size={46} />
          <Write x={960} y={360} size={52} weight={650} color={C.lemon} at={c("e1", 0.3)}>the root</Write>
          {[0, 1, 2].map((i) => <G key={i}><Node x={mid[i]} y={560} w={240} at={c.start - 0.4} color={C.bone} seed={i + 2} text={[1, 2, 3].map((k) => i * 3 + k).join("   ")} size={44} /><Arrow from={[760 + (i - 1) * 60, 398]} to={[mid[i], 550]} color={C.gray} at={c.start - 0.2} head={12} /></G>)}
          <Write x={1270} y={620} size={44} at={c("e2", 0.6)}>the leaves</Write>
        </G>
        <G at={deep}>
          <Node x={760} y={230} w={300} at={deep + 1.2} color={C.lemon} seed={1} text="1   10   19" size={44} />
          {mid.map((m, i) => <G key={m}><Node x={m} y={440} w={240} at={deep + 0.6 + i * 0.12} color={C.blue} seed={i + 2} text={[1, 4, 7].map((k) => i * 9 + k).join("   ")} /><Arrow from={[760 + (i - 1) * 60, 328]} to={[m, 430]} color={C.gray} at={deep + 1.7} head={12} /></G>)}
          {Array.from({ length: 9 }, (_, i) => <G key={i}><Node x={leaf(i)} y={650} w={110} at={deep + i * 0.06} color={C.bone} seed={i + 6} text={`${i * 3 + 1}–${i * 3 + 3}`} size={29} /><Arrow from={[mid[Math.floor(i / 3)] + ((i % 3) - 1) * 40, 538]} to={[leaf(i), 640]} color={C.gray} at={deep + 1.1} head={10} /></G>)}
          {[["the root", C.lemon, 290], ["signs", C.blue, 500], ["leaves", C.bone, 710]].map(([n, color, y], i) => (
            <G key={n as string}>
              <Write x={1400} y={y as number} size={44} weight={650} color={color as string} at={deep + 1.4 - i * 0.3}>{n as string}</Write>
              <Write x={1650} y={y as number} size={38} color={C.gray} at={c("e4", 0.35) + i * 0.4}>{`level ${3 - i}`}</Write>
            </G>
          ))}
        </G>
        <G at={c("e5")} out={c("e6")}><Meaning y={880} at={c("e5", 0.75)} word="B-tree">root, signs and leaves together</Meaning></G>
        <Punch at={c("e7", 0.3)} y={880}>the last sign that isn't bigger than your number</Punch>
      </>
    );
  },
  split: ({ c }) => {
    const h5 = c("h5");
    return (
      <>
        <G out={h5}>
          <Box x={510} y={250} w={900} h={110} at={c.start} color={C.blue} />
          <Write x={680} y={320} size={40} anchor="middle" color={C.blue} at={c.start + 0.3}>from 1 on ↓</Write>
          <Write x={960} y={320} size={40} anchor="middle" color={C.lemon} at={c("h3", 0.5)}>from 5 on ↓</Write>
          <Arrow from={[600, 368]} to={[500, 520]} color={C.blue} at={c.start + 0.5} />
          <Arrow from={[980, 368]} to={[1320, 520]} color={C.lemon} at={c("h3", 0.7)} />
          <Box x={330} y={540} w={540} h={130} at={c.start + 0.2} color={C.bone} />
          <G out={c("h2", 0.3)}><Write x={600} y={735} size={42} weight={650} anchor="middle" color={C.red} at={c("h1", 0.3)}>full</Write></G>
          {[1, 2, 3, 5, 6, 7].map((k, i) => {
            const t = c("h2", 0.45) + (i - 3) * 0.25;
            const cell = <><Box x={352 + i * 84} y={564} w={74} h={80} r={8} at={c.start + 0.3 + i * 0.05} seed={k} color={i > 2 ? C.lemon : C.bone} /><Write x={389 + i * 84} y={620} size={42} anchor="middle" at={c.start + 0.4 + i * 0.05} color={i > 2 ? C.lemon : C.bone}>{String(k)}</Write></>;
            return i > 2 ? <Move key={k} k={[[t, 0, 0], [t + 0.9, 468, 0]]}>{cell}</Move> : <G key={k}>{cell}</G>;
          })}
          <Box x={1050} y={540} w={540} h={130} at={c("h2", 0.08)} color={C.lemon} />
          <Move k={[[c("h2", 0.75), 0, 0], [c("h2", 0.98), 0, 142]]}>
            <G at={c("h1", 0.5)}><Box x={604} y={422} w={74} h={80} r={8} at={c("h1", 0.5)} color={C.green} /><Write x={641} y={478} size={42} anchor="middle" color={C.green} at={c("h1", 0.55)}>4</Write></G>
          </Move>
          <G at={c("h4")}><Meaning y={850} at={c("h4", 0.2)} word="split">one full page becomes two</Meaning></G>
        </G>
        <G at={h5} out={c("h6")}>
          <Node x={960} y={230} w={320} at={c("h5", 0.55)} color={C.lemon} seed={3} />
          <Write x={960} y={290} size={44} anchor="middle" color={C.lemon} at={c("h5", 0.6)}>new root</Write>
          {[640, 1280].map((x, i) => <G key={x}><Node x={x} y={450} w={360} at={c("h5", 0.2) + i * 0.3} color={C.blue} seed={i + 4} /><Write x={x} y={508} size={38} anchor="middle" color={C.blue} at={c("h5", 0.25) + i * 0.3}>half of the signs</Write><Arrow from={[960 + (i ? 60 : -60), 328]} to={[x, 440]} color={C.gray} at={c("h5", 0.7)} /></G>)}
          {[0, 1, 2, 3, 4, 5].map((i) => <G key={i}><Node x={460 + i * 200} y={680} w={150} at={h5 + 0.1 + i * 0.05} color={C.bone} seed={i + 8} /><Arrow from={[(i < 3 ? 640 : 1280) + ((i % 3) - 1) * 80, 548]} to={[460 + i * 200, 670]} color={C.gray} at={c("h5", 0.35)} head={11} /></G>)}
          <Punch at={c("h5", 0.75)} y={900}>one level higher</Punch>
        </G>
        <Punch at={c("h6", 0.2)} y={560} size={76}>watch it grow</Punch>
      </>
    );
  },
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["The signs say 1, 4 and 7. You want 5.", "Which sign do you follow?"]} answers={[{ at: c("r1"), head: "The one that says 4", sub: "the last one that isn't bigger than 5" }, { at: c("r2"), head: "7 is too far", sub: "and 1 leads to the wrong leaf" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Does a signpost know", "where the row is?"]} answers={[{ at: c("s1"), head: "No", sub: "it only knows the next page" }, { at: c("s2"), head: "Only the leaf knows", sub: "that's where the address is written" }]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "Leaf: a page with a piece of the sorted list" }, { at: "m2", text: "Signpost: a number, and a page to go to" }, { at: "m3", text: "Root: the page at the top, the start" }, { at: "m4", text: "Split: a full page becomes two" }]} /></G>
      <G at={c("m5")}>
        <Post x={700} y={340} at={c("m5")} left="1" right="104,311" />
        <Write x={1130} y={520} size={60} weight={650} color={C.lemon} at={c("m5", 0.45)}>1 in 200,000</Write>
        <Write x={1130} y={590} size={40} color={C.gray} at={c("m5", 0.65)}>how much time does it save?</Write>
      </G>
    </>
  ),
};
