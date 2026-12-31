import { Arrow, Box, C, G, Person, Punch, Stroke, Write } from "../../ink";
import { facts } from "../../facts";
import { IndexSketch } from "../../PageSketch";
import { Meaning, Question, Remember, Words } from "../../parts";
import { Post } from "../signs/scenes";
import type { SceneDraw } from "../../types";

const people = facts.insert.before.page.rows.map((r) => [String(r.slot), r.name, r.email, r.score]);
const COLS = [0, 130, 370, 860];
const HEAD = ["id", "name", "email", "score"];

/** The table users. `dim` fades rows out, `lit` colors one column. */
const Users = ({ x, y, at, dim, lit }: { x: number; y: number; at: number; dim?: { rows: number[]; at: number }; lit?: { col: number; at: number; color: string } }) => (
  <>
    {HEAD.map((h, j) => <Write key={h} x={x + COLS[j]} y={y} size={36} color={C.gray} at={at + j * 0.12}>{h}</Write>)}
    <Stroke d={`M ${x - 20} ${y + 24} Q ${x + 480} ${y + 19} ${x + 990} ${y + 25}`} color={C.gray} at={at + 0.3} />
    {people.map((r, i) => (
      <G key={r[0]} o={dim?.rows.includes(i) ? [[dim.at, 0.2]] : []}>
        {r.map((v, j) => (
          <G key={j}>
            <Write x={x + COLS[j]} y={y + 84 + i * 72} size={42} at={at + 0.4 + i * 0.2 + j * 0.06}>{v}</Write>
            {lit?.col === j ? <Write x={x + COLS[j]} y={y + 84 + i * 72} size={42} color={lit.color} at={lit.at + i * 0.12}>{v}</Write> : null}
          </G>
        ))}
      </G>
    ))}
  </>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <Person x={960} y={270} s={0.8} hair="glasses" at={c("o2") - 0.3} color={C.gray} />
      <Person x={480} y={560} s={0.95} hair="bun" mood="smile" at={c("o1", 0.1)} label="Ada" color={C.lemon} />
      <Person x={1440} y={560} s={0.95} hair="long" mood="smile" at={c("o1", 0.4)} label="Ada" color={C.blue} />
      <Write x={1080} y={250} size={46} at={c("o2", 0.35)}>“Ada, come here, please”</Write>
      <Arrow from={[620, 490]} to={[840, 380]} color={C.lemon} at={c("o3", 0.1)} />
      <Arrow from={[1300, 490]} to={[1080, 390]} color={C.blue} at={c("o3", 0.25)} />
      <Punch at={c("o3", 0.45)} y={960}>which one?</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={112} weight={750} anchor="middle" at={c.start + 0.2} dur={1}>How to point at one row</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.4)}>every row gets a number of its own</Write>
      <Words words={["Columns", "The key", "WHERE"]} at={(i) => c("i2", 0.2) + i * 1} />
    </>
  ),
  column: ({ c }) => (
    <>
      <Users x={420} y={280} at={c.start + 0.2} lit={{ col: 1, at: c("a2", 0.35), color: C.blue }} />
      <G out={c("a2")}>
        <Box x={390} y={320} w={1030} h={66} r={12} at={c("a1", 0.45)} color={C.lemon} />
        <Write x={360} y={368} size={44} weight={650} anchor="end" color={C.lemon} at={c("a1", 0.6)}>a row</Write>
      </G>
      <G at={c("a2")} out={c("a3")}>
        <Box x={530} y={236} w={214} h={450} r={12} at={c("a2", 0.08)} color={C.blue} />
        <Write x={637} y={200} size={44} weight={650} anchor="middle" color={C.blue} at={c("a2", 0.15)}>a column</Write>
      </G>
      <G at={c("a3")}>
        <Box x={1260} y={322} w={110} h={62} r={12} at={c("a3", 0.3)} color={C.green} />
        <Arrow from={[1530, 460]} to={[1382, 372]} color={C.green} at={c("a3", 0.4)} />
        <Write x={1550} y={490} size={44} weight={650} color={C.green} at={c("a3", 0.45)}>a value</Write>
      </G>
      <Punch at={c("a3", 0.6)} y={860}>the score of ada is 10</Punch>
    </>
  ),
  key: ({ c }) => (
    <>
      <Users x={420} y={260} at={c.start} lit={{ col: 0, at: c("k1", 0.3), color: C.lemon }} />
      <Box x={394} y={216} w={76} h={450} r={12} at={c("k2", 0.1)} color={C.lemon} />
      <Write x={330} y={420} size={44} weight={650} anchor="end" color={C.lemon} at={c("k2", 0.3)}>primary</Write>
      <Write x={330} y={474} size={44} weight={650} anchor="end" color={C.lemon} at={c("k2", 0.4)}>key</Write>
      <G at={c("k3")} out={c("k4", 0.1)}><Meaning y={800} at={c("k3", 0.45)} word="constraint">a rule that nobody can break</Meaning></G>
      <G at={c("k4", 0.12)}>
        <Box x={390} y={730} w={1030} h={72} r={12} at={c("k4", 0.15)} color={C.orange} />
        {["1", "bob", "bob@x.dev", "5"].map((v, j) => <Write key={v} x={420 + COLS[j]} y={782} size={42} color={C.orange} at={c("k4", 0.25) + j * 0.15}>{v}</Write>)}
        <Stroke d="M 384 768 C 346 700 346 440 384 366" color={C.red} at={c("k4", 0.6)} />
      </G>
      <Punch at={c("k4", 0.8)} y={930}>what will Postgres do?</Punch>
    </>
  ),
  where: ({ c }) => (
    <>
      <Write x={420} y={210} size={48} mono at={c("w2", 0.05)} dur={1.2}>SELECT * FROM users</Write>
      <Write x={1000} y={210} size={48} mono color={C.lemon} at={c("w2", 0.5)} dur={0.9}>WHERE id = 3;</Write>
      <Stroke d="M 1172 236 Q 1280 246 1360 235" color={C.lemon} at={c("w3", 0.1)} />
      <G at={c("w3")} out={c("w4")}><Write x={1266} y={286} size={38} anchor="middle" color={C.lemon} at={c("w3", 0.3)}>the condition</Write></G>
      <Users x={420} y={360} at={c.start + 0.3} dim={{ rows: [0, 1, 3, 4], at: c("w3", 0.65) }} />
      <G at={c("w4")}>
        {["score > 20", "name = 'ken'", "id = 5"].map((q, i) => <Write key={q} x={480 + i * 400} y={880} size={42} mono color={[C.blue, C.green, C.lemon][i]} at={c("w4", 0.1) + i * 0.9}>{q}</Write>)}
      </G>
      <Punch at={c("w4", 0.8)}>try a few</Punch>
    </>
  ),
  list: ({ c }) => (
    <>
      <Write x={960} y={190} size={48} anchor="middle" at={c("x1", 0.3)}>how did it know so quickly?</Write>
      <G o={[[c("x2", 0.5), 0.4]]}>
        <Box x={200} y={270} w={620} h={520} at={c("x1", 0.1)} color={C.gray} />
        <Write x={230} y={320} size={34} color={C.gray} at={c("x1", 0.15)}>the table users</Write>
        {people.map((r, i) => <Write key={r[0]} x={240} y={400 + i * 80} size={42} at={c("x1", 0.2) + i * 0.12}>{`${r[0]}   ${r[1]}`}</Write>)}
      </G>
      <IndexSketch x={1080} y={270} w={560} h={520} name="sorted list of ids" from={facts.insert.before.indexes.users_pkey} at={c("x2", 0.4)} hi={{ key: "1", at: c("x2", 0.9) }} />
      <Write x={1360} y={850} size={36} anchor="middle" color={C.gray} at={c("x2", 0.8)}>the number, and where to find it</Write>
      <G at={c("x3")} out={c("x5")}><Meaning y={950} at={c("x3", 0.3)} word="index">a sorted list that tells you where to look</Meaning></G>
      <Punch at={c("x5", 0.2)} y={950}>which indexes are there?</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["No two people have the same email.", "Is it a good primary key?"]} answers={[{ at: c("r1"), head: "It works, but it can change", sub: "then you have to change it everywhere" }, { at: c("r2"), head: "Better: a number that means nothing", sub: "it never has to change" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Can two rows have", "the same name?"]} answers={[{ at: c("s1"), head: "Yes", sub: "the name is not the key, so nobody checks" }, { at: c("s2"), head: "Unless you make a rule: unique", sub: "then Postgres says no to the second one" }]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "A row goes across, a column goes down" }, { at: "m2", text: "Primary key: only one row has this number" }, { at: "m3", text: "WHERE picks the rows that you want" }, { at: "m4", text: "Every primary key comes with an index" }]} /></G>
      <G at={c("m5")}>
        <Person x={620} y={420} s={1} hair="bun" mood="smile" at={c("m5")} />
        <Post x={1160} y={340} at={c("m5", 0.35)} left="?" right="?" />
      </G>
    </>
  ),
};
