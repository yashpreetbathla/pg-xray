import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { facts } from "../../facts";
import { IndexSketch, PageSketch } from "../../PageSketch";
import { Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const seed = facts.insert.before;
const people = seed.page.rows;

const Phone = ({ x, y, at, off }: { x: number; y: number; at: number; off?: number }) => (
  <G>
    <Box x={x} y={y} w={210} h={390} r={30} at={at} />
    <Stroke d={`M ${x + 80} ${y + 362} L ${x + 130} ${y + 362}`} at={at + 0.4} />
    <G at={at + 0.7} o={off ? [[off, 0]] : []}>
      <Write x={x + 105} y={y + 150} size={44} anchor="middle" color={C.lemon} at={at + 0.8}>ada</Write>
      <Write x={x + 105} y={y + 205} size={30} anchor="middle" color={C.gray} at={at + 1.1}>555 0101</Write>
    </G>
  </G>
);

function UsersTable({ x, y, at }: { x: number; y: number; at: (row: number) => number }) {
  const cols = [0, 130, 370, 860];
  return (
    <>
      {["id", "name", "email", "score"].map((h, i) => <Write key={h} x={x + cols[i]} y={y} size={36} color={C.gray} at={at(0) + i * 0.12}>{h}</Write>)}
      <Stroke d={`M ${x - 20} ${y + 24} Q ${x + 480} ${y + 19} ${x + 990} ${y + 25}`} color={C.gray} at={at(0) + 0.3} />
      {people.map((r, i) => (
        <G key={r.slot}>
          {[String(i + 1), r.name, r.email, r.score].map((v, j) => <Write key={j} x={x + cols[j]} y={y + 86 + i * 72} size={42} at={at(i + 1) + j * 0.1}>{v}</Write>)}
        </G>
      ))}
    </>
  );
}

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.42]]}>
        <Person x={420} y={400} s={1} hair="bun" mood="smile" at={0.3} />
        <Phone x={700} y={330} at={0.8} off={c("o1", 0.72)} />
        <G at={c("o2")}>
          <Arrow from={[960, 520]} to={[1130, 520]} at={c("o2")} />
          <Write x={1045} y={480} size={34} anchor="middle" color={C.gray} at={c("o2") + 0.2}>tomorrow</Write>
          <Phone x={1190} y={330} at={c("o2") + 0.4} />
        </G>
      </G>
      <Punch at={c("o3")} y={900}>somebody promised not to lose it</Punch>
    </>
  ),

  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={118} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>What a table really is</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c.start + 1}>Postgres, from zero</Write>
      <Words words={["Ask", "Look inside", "Find"]} at={(i) => c("i2") + i * 0.8} />
    </>
  ),

  ask: ({ c }) => (
    <>
      <G o={[[c("a3"), 0.42]]}>
        <Label x={120} y={190} w={320} h={120} at={c("a1")} size={50} color={C.lemon}>SQL</Label>
        <Write x={500} y={268} size={54} mono at={c("a2")} dur={1.4}>SELECT * FROM users;</Write>
        <Write x={500} y={330} size={34} color={C.gray} at={c("a2", 0.35)}>* means everything</Write>
      </G>
      <UsersTable x={460} y={450} at={(i) => c("a3") + i * 0.55} />
      <Stroke d="M 440 498 Q 420 530 440 562" color={C.lemon} at={c("a3", 0.45)} w={5} dur={0.4} />
      <Write x={400} y={545} size={38} color={C.lemon} anchor="end" at={c("a3", 0.45) + 0.2}>one row</Write>
    </>
  ),

  inside: ({ c }) => (
    <>
      <G out={c("n2") - 0.1}>
        <G o={[[c("n1", 0.45), 0.42]]}><UsersTable x={460} y={330} at={() => c.start + 0.1} /></G>
        <Punch at={c("n1", 0.45)}>only what Postgres shows you</Punch>
      </G>
      <G o={[[c("n5"), 0.3], [c("n6"), 1]]}>
        <Write x={150} y={290} size={40} color={C.gray} at={c("n2")}>one file on the disk</Write>
        <Box x={150} y={330} w={1620} h={190} at={c("n2") + 0.2} />
        <G o={[[c("n3") - 0.2, 0]]}>
          <Write x={960} y={445} size={46} mono anchor="middle" color={C.gray} at={c("n2", 0.45)} dur={1.6}>01101001 00101110 11010010 01100101 0110…</Write>
        </G>
        {[1, 2, 3, 4].map((i) => <Stroke key={i} d={`M ${150 + i * 324} 332 L ${151 + i * 324} 518`} at={c("n3") + i * 0.25} dur={0.35} />)}
        {[0, 1, 2, 3, 4].map((i) => <Write key={i} x={312 + i * 324} y={440} size={44} anchor="middle" color={i === 0 ? C.lemon : C.bone} at={c("n4") + i * 0.12}>{`page ${i}`}</Write>)}
        <Write x={312} y={575} size={36} color={C.gray} anchor="middle" at={c("n3", 0.62)}>8 kilobytes</Write>
      </G>
      <G at={c("n5")}>
        <Box x={430} y={690} w={440} h={210} at={c("n5", 0.35)} />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const x = 508 + (i % 3) * 142;
          const y = 748 + Math.floor(i / 3) * 96;
          return <Stroke key={i} d={`M ${x} ${y - 38} C ${x + 32} ${y - 34} ${x + 36} ${y + 34} ${x} ${y + 34} C ${x - 36} ${y + 34} ${x - 32} ${y - 34} ${x} ${y - 38}`} color={i === 1 ? C.lemon : C.bone} at={c("n5", 0.3) + i * 0.1} />;
        })}
        <Write x={650} y={965} size={36} color={C.gray} anchor="middle" at={c("n5", 0.7)}>one egg? take the box</Write>
      </G>
      <G at={c("n6")}>
        <Write x={1010} y={775} size={50} at={c("n6", 0.2)}>one row?</Write>
        <Write x={1010} y={855} size={58} weight={650} color={C.lemon} at={c("n6", 0.58)}>take the whole page</Write>
      </G>
    </>
  ),

  page: ({ c }) => (
    <>
      <PageSketch
        x={330} y={190} w={1150} h={690} from={seed.page} xminAt={null}
        frameAt={c("p1")} rowAt={(i) => (i === 0 ? c("p2", 0.3) : c("p2", 0.68) + (i - 1) * 0.35)} slotsAt={c("p3", 0.4)}
        point={[{ slot: 1, at: c("p4"), out: c("p5") }, { slot: 5, at: c("p4", 0.5), out: c("p5") }]}
        freeAt={c("p5", 0.62)}
      />
      <G at={c("p5")} out={c("p6")}>
        <Arrow from={[1560, 260]} to={[1560, 400]} color={C.blue} at={c("p5")} />
        <Write x={1595} y={345} size={38} color={C.blue} at={c("p5") + 0.2}>slots</Write>
        <Arrow from={[1560, 820]} to={[1560, 680]} color={C.blue} at={c("p5", 0.28)} />
        <Write x={1595} y={765} size={38} color={C.blue} at={c("p5", 0.28) + 0.2}>rows</Write>
      </G>
      <Punch at={c("p6", 0.55)}>where will linus go?</Punch>
    </>
  ),

  address: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>Every row has an address</Title>
      <G o={[[c("d3"), 0.42]]}>
        <Write x={960} y={480} size={150} weight={650} anchor="middle" color={C.lemon} at={c("d1", 0.3)} dur={0.8}>(0, 5)</Write>
        <Arrow from={[760, 610]} to={[875, 505]} color={C.blue} at={c("d1", 0.4)} />
        <Write x={740} y={660} size={44} anchor="middle" color={C.blue} at={c("d1", 0.4) + 0.2}>page</Write>
        <Arrow from={[1160, 610]} to={[1050, 505]} color={C.blue} at={c("d1", 0.55)} />
        <Write x={1180} y={660} size={44} anchor="middle" color={C.blue} at={c("d1", 0.55) + 0.2}>slot</Write>
        <Write x={1330} y={475} size={52} at={c("d2", 0.5)}>= ken</Write>
      </G>
      <Write x={960} y={830} size={52} mono anchor="middle" at={c("d3", 0.6)} dur={1.2}>SELECT ctid, * FROM users;</Write>
      <Write x={960} y={900} size={36} color={C.gray} anchor="middle" at={c("d4")}>hidden, not secret</Write>
    </>
  ),

  find: ({ c }) => {
    const rows = [...people];
    return (
      <>
        <Write x={960} y={190} size={50} mono anchor="middle" at={c("f1", 0.3)} dur={1.1}>WHERE email = 'ken@thompson.dev'</Write>
        <G o={[[c("f4"), 0.42]]} out={c("f6", 0.35)}>
          {rows.map((r, i) => (
            <G key={r.slot} o={[[c("f2", 0.3) + i * 0.3, i === 4 ? 1 : 0.42]]}>
              <Box x={140} y={270 + i * 88} w={560} h={70} r={10} at={c.start + 0.4 + i * 0.12} seed={i + 5} color={i === 4 ? C.lemon : C.bone} />
              <Write x={165} y={316 + i * 88} size={36} at={c.start + 0.6 + i * 0.12} color={i === 4 ? C.lemon : C.bone}>{r.email}</Write>
            </G>
          ))}
          <Write x={420} y={790} size={40} color={C.red} anchor="middle" at={c("f3", 0.12)}>… and 4,999,995 more</Write>
          <Write x={420} y={850} size={36} color={C.gray} anchor="middle" at={c("f3", 0.5)}>read them all, for one person</Write>
        </G>
        <G at={c("f4")}>
          <IndexSketch x={860} y={270} w={840} h={430} name="index on email" from={seed.indexes.users_email_idx} at={c("f4", 0.25)} hi={{ key: "ken@thompson.dev", at: c("f5", 0.45) }} />
          <Arrow from={[1810, 330]} to={[1722, 640]} bend={-60} color={C.lemon} at={c("f5", 0.3)} />
        </G>
        <G at={c("f6", 0.35)}>
          <Arrow from={[850, 660]} to={[705, 660]} color={C.lemon} at={c("f6", 0.4)} />
          <Label x={140} y={610} w={550} h={100} color={C.lemon} at={c("f6", 0.5)}>page 0, slot 5: ken</Label>
        </G>
        <Punch at={c("f6", 0.55)}>one jump, not five million steps</Punch>
      </>
    );
  },

  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["You ask for one tiny row.", "How much does Postgres read?"]} answers={[{ at: c("r1"), head: "The whole page", sub: "8 kilobytes, even for one row" }, { at: c("r2"), head: "Or nothing from the disk", sub: "if the page is already in memory" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["The page is full. You add one more row.", "What happens?"]} answers={[{ at: c("s1"), head: "Another page with room", sub: "Postgres keeps a map of free space" }, { at: c("s2"), head: "Or a new page", sub: "the file grows by 8 kilobytes" }]} />,

  play: ({ c }) => <Playground c={c} commands={["CREATE TABLE pets (…);", "SELECT upper(name) …", "INSERT INTO users …"]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}>
        <Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "A table is a file, cut into pages" }, { at: "m2", text: "Slots at the top, rows at the bottom" }, { at: "m3", text: "Page and slot are the address of a row" }, { at: "m4", text: "An index is a sorted list of addresses" }]} />
      </G>
      <G at={c("m5")}>
        <Person x={620} y={420} s={1} hair="bun" mood="smile" at={c("m5")} />
        <Label x={900} y={430} w={480} h={150} size={60} color={C.lemon} at={c("m5", 0.5)}>ada, or ada?</Label>
        <Write x={1140} y={670} size={40} color={C.gray} anchor="middle" at={c("m5", 0.55)}>how do you point at one row?</Write>
      </G>
    </>
  ),
};
