import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Write } from "../../ink";
import { facts } from "../../facts";
import { Meaning, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const first = facts.hot.before.page.rows[0].xmin;
const mine = facts.hot.after.page.rows.at(-1)!.xmin;

/** An open parcel; the lid closes at `shut`. */
const Parcel = ({ x, y, w = 620, h = 340, at, shut, color = C.lemon }: { x: number; y: number; w?: number; h?: number; at: number; shut?: number; color?: string }) => (
  <G>
    <Box x={x} y={y} w={w} h={h} at={at} color={color} />
    <G out={shut}><Stroke d={`M ${x + 6} ${y} L ${x - 70} ${y - 80} M ${x + w - 6} ${y} L ${x + w + 70} ${y - 80}`} color={color} at={at + 0.4} /></G>
    {shut !== undefined ? <Stroke d={`M ${x + w / 2 - 50} ${y + 3} L ${x + w / 2 - 50} ${y + 60} L ${x + w / 2 + 50} ${y + 60} L ${x + w / 2 + 50} ${y + 3}`} color={color} at={shut} /> : null}
  </G>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <Person x={430} y={370} s={0.95} hair="short" mood="flat" at={0.4} label="you" />
      <Person x={1490} y={370} s={0.95} hair="long" mood="smile" at={0.8} label="your friend" color={C.blue} />
      <Arrow from={[620, 400]} to={[1300, 400]} bend={-70} color={C.lemon} at={c("o1", 0.4)} dur={1.2} />
      <Write x={960} y={310} size={52} weight={650} anchor="middle" color={C.lemon} at={c("o1", 0.55)}>10 euros</Write>
      <Write x={430} y={760} size={56} weight={650} anchor="middle" color={C.red} at={c("o2", 0.5)}>10 less</Write>
      <Stroke d="M 900 330 L 1020 470 M 1020 330 L 900 470" color={C.red} w={7} at={c("o3", 0.3)} />
      <Write x={1490} y={760} size={56} weight={650} anchor="middle" color={C.gray} at={c("o3", 0.75)}>nothing</Write>
      <Punch at={c("o4", 0.2)} y={930}>where is the money?</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={124} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>All of it, or nothing</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i2", 0.1)}>the transaction</Write>
      <Words words={["Commit", "Rollback", "The number"]} at={(i) => c("i2", 0.35) + i * 0.9} />
    </>
  ),
  money: ({ c }) => (
    <>
      <Parcel x={650} y={420} at={c("a3", 0.1)} />
      <G o={[[c("a2", 0.2), 0.35], [c("a3"), 1]]}><Label x={700} y={450} w={520} h={110} at={c("a1", 0.4)} color={C.orange}>10 less for you</Label></G>
      <Label x={700} y={610} w={520} h={110} at={c("a1", 0.7)} color={C.green}>10 more for your friend</Label>
      <G at={c("a2")} out={c("a3")}><Write x={960} y={860} size={48} anchor="middle" color={C.red} at={c("a2", 0.3)}>only one of them: a disaster</Write></G>
      <G at={c("a3")} out={c("a4")}><Meaning y={870} at={c("a3", 0.6)} word="transaction">a package of changes</Meaning></G>
      <G at={c("a4")}>
        <Write x={960} y={260} size={64} mono anchor="middle" color={C.lemon} at={c("a4", 0.5)}>BEGIN;</Write>
        <Punch at={c("a4", 0.6)} y={870}>begin opens the package</Punch>
      </G>
    </>
  ),
  commit: ({ c }) => (
    <>
      <Write x={440} y={250} size={46} mono color={C.lemon} at={c.start}>BEGIN;</Write>
      <Parcel x={180} y={400} w={560} h={330} at={c.start + 0.1} shut={c("b3", 0.75)} />
      {["change", "change", "change"].map((s, i) => <Label key={i} x={210 + i * 172} y={500 + (i % 2) * 90} w={156} h={76} size={34} at={c("b1", 0.25) + i * 0.5} color={C.orange}>{s}</Label>)}
      <G at={c("b2")}>
        <Person x={1200} y={330} s={0.6} hair="bun" at={c("b2", 0.3)} color={C.gray} />
        <Person x={1420} y={330} s={0.6} hair="long" at={c("b2", 0.36)} color={C.gray} />
        <Person x={1640} y={330} s={0.6} hair="glasses" at={c("b2", 0.42)} color={C.gray} />
        <G out={c("b4")}><Write x={1420} y={570} size={42} anchor="middle" color={C.gray} at={c("b2", 0.6)}>they see nothing of it, yet</Write></G>
      </G>
      <Write x={460} y={820} size={56} mono anchor="middle" color={C.green} at={c("b3", 0.4)}>COMMIT;</Write>
      <G at={c("b3")} out={c("b4")}><Punch at={c("b3", 0.7)} y={940} color={C.green}>I'm done. Keep it.</Punch></G>
      <G at={c("b4")}>
        {[0, 1, 2].map((i) => <Arrow key={i} from={[760, 560]} to={[1130 + i * 220, 500]} bend={40} color={C.green} at={c("b4", 0.1) + i * 0.12} dur={0.8} />)}
        <Write x={1420} y={630} size={46} weight={650} anchor="middle" color={C.green} at={c("b4", 0.45)}>now everybody sees all of it</Write>
      </G>
      <G at={c("b5")}><Punch at={c("b5", 0.2)} y={940}>grace gives 5 points to ada</Punch></G>
    </>
  ),
  rollback: ({ c }) => (
    <>
      <G o={[[c("c3", 0.3), 0.22]]}>
        <Parcel x={240} y={380} w={560} h={330} at={c.start + 0.1} />
        {["change", "change", "change"].map((s, i) => <Label key={i} x={270 + i * 172} y={480 + (i % 2) * 90} w={156} h={76} size={34} at={c.start + 0.5 + i * 0.2} color={C.orange}>{s}</Label>)}
      </G>
      <Stroke d="M 250 390 L 790 700 M 790 390 L 250 700" color={C.red} w={6} at={c("c3", 0.2)} dur={0.9} />
      <Write x={520} y={800} size={56} mono anchor="middle" color={C.red} at={c("c2", 0.3)}>ROLLBACK;</Write>
      <Write x={520} y={870} size={42} anchor="middle" color={C.gray} at={c("c2", 0.7)}>forget it</Write>
      <G at={c("c4")} o={[[c("c5"), 0.35]]}>
        <Write x={1080} y={330} size={40} color={C.gray} at={c("c4", 0.05)}>the same thing happens:</Write>
        <Label x={1080} y={380} w={560} h={110} color={C.red} at={c("c4", 0.35)}>after an error</Label>
        <Label x={1080} y={530} w={560} h={110} color={C.red} at={c("c4", 0.7)}>when the power goes out</Label>
      </G>
      <G at={c("c5")}><Punch at={c("c5", 0.7)} y={980}>who is still there?</Punch></G>
    </>
  ),
  alone: ({ c }) => (
    <>
      {["UPDATE … ;", "INSERT … ;", "DELETE … ;"].map((s, i) => (
        <G key={s}>
          <Write x={390 + i * 570} y={556} size={42} mono anchor="middle" at={c("d1", 0.2) + i * 0.4}>{s}</Write>
          <Parcel x={200 + i * 570} y={420} w={380} h={180} at={c("d2", 0.1) + i * 0.4} shut={c("d2", 0.35) + i * 0.4} />
        </G>
      ))}
      <G at={c("d2")} out={c("d3")}><Meaning y={740} at={c("d2", 0.5)} word="statement">one sentence of SQL</Meaning></G>
      <Punch at={c("d3", 0.2)} y={760}>you've used them all the time</Punch>
    </>
  ),
  number: ({ c }) => (
    <>
      {[Number(mine) - 1, Number(mine), Number(mine) + 1].map((n, i) => (
        <G key={n}>
          <Parcel x={230 + i * 560} y={330} w={340} h={180} at={c("e1", 0.02) + i * 0.5} shut={c("e1", 0.12) + i * 0.5} color={i === 1 ? C.lemon : C.bone} />
          <Write x={400 + i * 560} y={468} size={60} weight={650} anchor="middle" color={i === 1 ? C.lemon : C.bone} at={c("e1", 0.3) + i * 0.7}>{String(n)}</Write>
          {i < 2 ? <Arrow from={[600 + i * 560, 430]} to={[760 + i * 560, 430]} color={C.gray} at={c("e1", 0.4) + i * 0.7} /> : null}
        </G>
      ))}
      <G at={c("e2")} out={c("e3")}><Meaning y={630} at={c("e2", 0.1)} word="transaction id">the number of the package</Meaning></G>
      <G at={c("e2", 0.4)}>
        <Box x={400} y={690} w={1120} h={90} at={c("e2", 0.45)} color={C.lemon} />
        <Write x={440} y={750} size={46} at={c("e2", 0.5)}>ada     11</Write>
        <Write x={1480} y={750} size={42} anchor="end" color={C.lemon} at={c("e2", 0.65)}>{`written by ${mine}`}</Write>
        <Box x={400} y={800} w={1120} h={90} at={c("e3", 0.05)} />
        <Write x={440} y={860} size={46} at={c("e3", 0.1)}>grace   20</Write>
        <Write x={1480} y={860} size={42} anchor="end" color={C.gray} at={c("e3", 0.2)}>{`written by ${first}`}</Write>
      </G>
      <Punch at={c("e4", 0.2)} y={985}>what's your number?</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["Begin. Delete all users. Laptop dies.", "Are the users gone?"]} answers={[{ at: c("r1"), head: "No", sub: "you never said commit" }, { at: c("r2"), head: "The package was never finished", sub: "so nothing in it counts" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["You only want to read.", "Do you need a transaction?"]} answers={[{ at: c("s1"), head: "There always is one", sub: "for a single question, don't think about it" }, { at: c("s2"), head: "Several questions that belong together?", sub: "then open one yourself" }]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "Transaction: all of it, or nothing" }, { at: "m2", text: "Commit: keep it" }, { at: "m3", text: "Rollback: forget it" }, { at: "m4", text: "Every change carries a number" }]} /></G>
      <G at={c("m5")}>
        <Person x={620} y={420} s={1} hair="long" mood="smile" at={c("m5")} />
        <Label x={900} y={430} w={480} h={150} size={60} color={C.lemon} at={c("m5", 0.25)}>UPDATE</Label>
        <Write x={1140} y={670} size={40} color={C.gray} anchor="middle" at={c("m5", 0.45)}>it never changes a row</Write>
      </G>
    </>
  ),
};
