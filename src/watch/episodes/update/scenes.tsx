import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { facts } from "../../facts";
import { IndexSketch, PageSketch } from "../../PageSketch";
import { NumberedList, Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const { hot, vacuum } = facts;
const tx = hot.after.page.rows.at(-1)!.xmin;

const Row = ({ x, y, w = 420, at, color = C.bone, children }: { x: number; y: number; w?: number; at: number; color?: string; children: string }) => (
  <Label x={x} y={y} w={w} h={100} at={at} color={color} size={46}>{children}</Label>
);

const Lines = ({ x, y, n, at }: { x: number; y: number; n: number; at: number }) => (
  <>{Array.from({ length: n }, (_, i) => <Stroke key={i} d={`M ${x} ${y + i * 74} Q ${x + 240} ${y - 3 + i * 74} ${x + 470} ${y + i * 74}`} color="#4A4A44" at={at + i * 0.07} w={2.4} />)}</>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.42]]}>
        <Person x={330} y={400} s={1} hair="long" mood="smile" at={0.3} />
        <Write x={570} y={420} size={46} mono at={c("o1", 0.15)} dur={1.2}>UPDATE users</Write>
        <Write x={570} y={490} size={46} mono at={c("o1", 0.5)} dur={1.2}>SET score = 11</Write>
        <Write x={570} y={590} size={48} color={C.green} at={c("o2", 0.4)}>done</Write>
      </G>
      <G at={c("o3")}>
        <Box x={1180} y={290} w={560} h={460} color={C.gray} at={c("o3")} />
        <Row x={1230} y={600} w={460} at={c("o3", 0.55)}>ada   10</Row>
        <Row x={1230} y={470} w={460} color={C.lemon} at={c("o4", 0.3)}>ada   11</Row>
      </G>
      <Punch at={c("o5")} y={900}>why two?</Punch>
    </>
  ),

  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={104} weight={750} anchor="middle" at={c.start + 0.2} dur={1}>Postgres never changes a row</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.6)}>it writes a new one</Write>
      <Words words={["Why", "What it costs", "Who cleans up"]} at={(i) => c("i3", i * 0.33)} />
    </>
  ),

  why: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>Two people, one row</Title>
      <Person x={330} y={420} s={0.85} hair="glasses" at={c("w1")} label="reads a long report" />
      <Person x={1590} y={420} s={0.85} hair="long" at={c("w1", 0.4)} label="changes a number" />
      <G o={[[c("w5"), 0]]}>
        <Row x={750} y={430} at={c("w2", 0.2)}>ada   10</Row>
        <Arrow from={[740, 480]} to={[520, 480]} color={C.blue} at={c("w2", 0.3)} />
        <Arrow from={[1400, 480]} to={[1185, 480]} color={C.orange} at={c("w2", 0.7)} />
        <Write x={960} y={640} size={46} color={C.red} anchor="middle" at={c("w3", 0.4)}>half old, half new</Write>
        <Write x={960} y={715} size={46} color={C.red} anchor="middle" at={c("w4", 0.3)}>or somebody waits</Write>
      </G>
      <G at={c("w5", 0.35)}>
        <Row x={750} y={360} at={c("w5", 0.4)}>ada   10</Row>
        <Row x={750} y={540} color={C.lemon} at={c("w5", 0.65)}>ada   11</Row>
        <Arrow from={[740, 410]} to={[520, 460]} color={C.blue} at={c("w6")} />
        <Write x={960} y={345} size={32} color={C.gray} anchor="middle" at={c("w6", 0.1)}>what the report sees</Write>
        <Arrow from={[1400, 500]} to={[1185, 585]} color={C.orange} at={c("w6", 0.5)} />
        <Write x={960} y={690} size={32} color={C.gray} anchor="middle" at={c("w6", 0.6)}>what everyone sees from now on</Write>
      </G>
      <Punch at={c("w7")} y={870}>nobody waits</Punch>
      <Write x={960} y={940} size={38} color={C.gray} anchor="middle" at={c("w7", 0.6)}>MVCC: multi-version concurrency control</Write>
    </>
  ),

  picture: ({ c }) => (
    <>
      <Box x={620} y={210} w={680} h={600} r={20} at={c("b1", 0.35)} />
      <Stroke d="M 720 214 L 721 806" color="#4A4A44" at={c("b1", 0.45)} w={2.4} />
      {[0, 1, 2, 3, 4, 5].map((i) => <Stroke key={i} d={`M 612 ${262 + i * 98} A 16 16 0 1 1 634 ${280 + i * 98}`} color={C.gray} at={c("b1", 0.5) + i * 0.08} />)}
      <Lines x={770} y={340} n={6} at={c("b1", 0.55)} />
      <G o={[[c("b2", 0.5), 0.5]]}>
        <Write x={790} y={400} size={56} at={c("b1", 0.7)}>ada: 10 points</Write>
        <Stroke d="M 775 388 Q 960 372 1190 384" color={C.red} w={5} at={c("b2", 0.35)} />
      </G>
      <Write x={790} y={474} size={56} color={C.lemon} at={c("b2", 0.68)}>ada: 11 points</Write>
      <Punch at={c("b3")} y={930}>a table is a notebook, written in pen</Punch>
    </>
  ),

  page: ({ c }) => (
    <>
      <PageSketch x={250} y={180} w={1180} h={650} from={hot.before.page} frameAt={c.start + 0.2} slotsAt={c("p1", 0.4)} rowAt={(i) => c("p1", 0.5) + i * 0.18} xminAt={c("p3")} xmaxAt={c("p4")} />
      <G at={c("p3")} o={[[c("p4"), 0.42]]}>
        <Write x={1480} y={470} size={44} weight={650} color={C.lemon} at={c("p3")}>xmin</Write>
        <Write x={1480} y={522} size={36} color={C.gray} at={c("p3", 0.4)}>who wrote it</Write>
      </G>
      <G at={c("p4")}>
        <Write x={1480} y={640} size={44} weight={650} color={C.orange} at={c("p4")}>xmax</Write>
        <Write x={1480} y={692} size={36} color={C.gray} at={c("p4", 0.3)}>who replaced it</Write>
        <Write x={1480} y={740} size={36} color={C.gray} at={c("p4", 0.75)}>0 = nobody</Write>
      </G>
      <Punch at={c("p2")} y={950}>two hidden numbers in every row</Punch>
    </>
  ),

  update: ({ c }) => (
    <>
      <Write x={250} y={172} size={38} mono at={c("u1", 0.2)} dur={1.6}>UPDATE users SET score = score + 1 WHERE id = 1;</Write>
      <PageSketch x={250} y={245} w={1140} h={640} from={hot.before.page} to={hot.after.page} cue={{ row: c("u2", 0.3), xmax: c("u3", 0.35), next: c("u4", 0.4), settle: c("u2") }} />
      <G at={c("u2")} o={[[c("u3"), 0.42]]}>
        <Write x={1500} y={440} size={44} weight={650} color={C.lemon} at={c("u2", 0.2)}>1. new copy</Write>
        <Write x={1500} y={490} size={34} color={C.gray} at={c("u2", 0.6)}>{`xmin ${tx}: that's us`}</Write>
      </G>
      <G at={c("u3")} o={[[c("u4"), 0.42]]}>
        <Write x={1500} y={590} size={44} weight={650} color={C.orange} at={c("u3", 0.2)}>2. xmax</Write>
        <Write x={1500} y={640} size={34} color={C.gray} at={c("u3", 0.5)}>{`replaced by ${tx}`}</Write>
      </G>
      <G at={c("u4")}>
        <Write x={1500} y={740} size={44} weight={650} color={C.orange} at={c("u4", 0.2)}>3. pointer</Write>
        <Write x={1500} y={790} size={34} color={C.gray} at={c("u4", 0.5)}>old → new</Write>
      </G>
      <Punch at={c("u5", 0.3)}>nothing was erased</Punch>
    </>
  ),

  index: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>The expensive part</Title>
      <Label x={760} y={300} w={400} h={110} color={C.lemon} at={c("x2", 0.55)}>new copy (0, 7)</Label>
      {["index on id", "index on email", "index on name", "index on city"].map((n, i) => (
        <G key={n}>
          <Label x={150 + i * 420} y={600} w={360} h={130} size={40} at={(i < 2 ? c("x1", 0.4) : c("x3", 0.55)) + i * 0.15}>{n}</Label>
          <Arrow from={[880 + i * 55, 418]} to={[330 + i * 420, 590]} color={C.orange} at={c("x3", 0.25) + (i < 2 ? i * 0.3 : 1.6 + i * 0.3)} />
          <Write x={330 + i * 420} y={790} size={36} color={C.orange} anchor="middle" at={c("x3", 0.35) + (i < 2 ? i * 0.3 : 1.6 + i * 0.3)}>+ 1 entry</Write>
        </G>
      ))}
      <Punch at={c("x4")} y={930} color={C.red}>10 indexes: 10 more writes</Punch>
    </>
  ),

  hot: ({ c }) => (
    <>
      <G out={c("h4") - 0.3}>
        <Title at={c.start + 0.1}>The shortcut</Title>
        <NumberedList y={430} items={[{ at: c("h2"), head: "No indexed column changed", sub: "score has no index, so score is fine" }, { at: c("h3"), head: "The new copy fits on the same page", sub: "that's what free space is for" }]} />
      </G>
      <G at={c("h4")} out={c("h7")}>
        <IndexSketch x={90} y={250} w={330} h={420} name="index on id" from={hot.after.indexes.users_pkey} at={c("h4") - 0.2} hi={{ key: "1", at: c("h4", 0.6) }} />
        <PageSketch x={560} y={200} w={1130} h={620} from={hot.after.page} frameAt={c("h4") - 0.2} point={[{ slot: 1, at: c("h4", 0.75) }]} />
        <Arrow from={[428, 350]} to={[582, 250]} color={C.blue} at={c("h4", 0.6)} />
        <Punch at={c("h6")} y={930}>HOT: the index never noticed</Punch>
        <Write x={960} y={990} size={36} color={C.gray} anchor="middle" at={c("h6", 0.25)}>heap-only tuple</Write>
      </G>
      <G at={c("h7", 0.25)}>
        <Write x={960} y={440} size={46} mono anchor="middle" at={c("h7", 0.25)} dur={1.6}>SET email = 'grace@navy.mil'</Write>
        <Label x={520} y={560} w={400} h={120} at={c("h7", 0.55)}>index on id</Label>
        <Label x={1000} y={560} w={400} h={120} at={c("h7", 0.6)}>index on email</Label>
        <Punch at={c("h7", 0.75)} y={820}>how many new entries?</Punch>
      </G>
    </>
  ),

  clean: ({ c }) => (
    <>
      <PageSketch x={250} y={200} w={1140} h={660} from={vacuum.before.page} to={vacuum.after.page} frameAt={c.start} cue={{ row: c("v5", 0.3), xmax: -9, next: -9, settle: c("v5", 0.5) }} />
      <G at={c("v1")} out={c("v3") - 0.1}>
        <Write x={1500} y={430} size={44} weight={650} color={C.red} at={c("v2", 0.1)}>dead rows</Write>
        <Write x={1500} y={482} size={34} color={C.gray} at={c("v1", 0.4)}>nobody sees them</Write>
        <Write x={1500} y={528} size={34} color={C.gray} at={c("v1", 0.7)}>they still take space</Write>
      </G>
      <G at={c("v3")} o={[[c("v5"), 0.42]]} out={c("v6")}>
        <Label x={1480} y={390} w={320} h={110} color={C.green} at={c("v3")}>VACUUM</Label>
        <Write x={1640} y={570} size={38} anchor="middle" at={c("v4")}>can anybody</Write>
        <Write x={1640} y={618} size={38} anchor="middle" at={c("v4", 0.4)}>still see this?</Write>
      </G>
      <G at={c("v6")}>
        <Arrow from={[1490, 330]} to={[325, 192]} bend={215} color={C.orange} at={c("v6", 0.05)} dur={0.9} />
        <Write x={1500} y={350} size={44} weight={650} color={C.orange} at={c("v6", 0.1)}>slot 1: →6</Write>
        <Write x={1500} y={402} size={34} color={C.gray} at={c("v6", 0.4)}>the index points here,</Write>
        <Write x={1500} y={446} size={34} color={C.gray} at={c("v6", 0.5)}>so it has to stay</Write>
        <Write x={1500} y={560} size={44} weight={650} at={c("v6", 0.75)}>slot 2: empty</Write>
        <Write x={1500} y={612} size={34} color={C.gray} at={c("v6", 0.85)}>ready for a new row</Write>
      </G>
      <Punch at={c("v5")}>the space is free again</Punch>
    </>
  ),

  q1: ({ c }) => <Question c={c} n={1} of={3} ask="q1" think={5} q={["Update a million rows, then roll back.", "Is the table as small as before?"]} answers={[{ at: c("r1"), head: "No", sub: "a million new copies are in the file" }, { at: c("r2"), head: "Rollback only says: doesn't count", sub: "nothing is undone, the copies are dead" }, { at: c("r3"), head: "VACUUM frees the space", sub: "for new rows, not for the disk" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={3} ask="q2" think={5} q={["You index score, and it changes all day.", "What did you just lose?"]} answers={[{ at: c("s1"), head: "HOT", sub: "score is an indexed column now" }, { at: c("s2"), head: "Every update writes to every index", sub: "not only to the new one" }, { at: c("s3"), head: "Faster to read, slower to write", sub: "an index is never free" }]} />,
  q3: ({ c }) => <Question c={c} n={3} of={3} ask="q3" think={5} q={["A report from yesterday still runs.", "Why does the table grow?"]} answers={[{ at: c("k1"), head: "Can anybody still see this?", sub: "the one question VACUUM asks" }, { at: c("k2"), head: "Yes: the report", sub: "it needs the rows from yesterday" }, { at: c("k3"), head: "So nothing newer is cleaned", sub: "one old query holds back the whole table" }]} />,

  play: ({ c }) => <Playground c={c} commands={["UPDATE users SET name = …", "DELETE FROM users …", "VACUUM FULL users;"]} />,
  remember: ({ c }) => <Remember c={c} title="Five things to remember" titleAt="m0" items={[{ at: "m1", text: "An update writes a new copy" }, { at: "m2", text: "xmin: who wrote it. xmax: who replaced it" }, { at: "m3", text: "Readers don't wait for writers" }, { at: "m4", text: "Same page, no indexed column: HOT" }, { at: "m5", text: "Old copies stay until VACUUM comes" }]} />,
};
