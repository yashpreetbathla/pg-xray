import { Arrow, Box, C, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { facts } from "../../facts";
import { NumberedList, Playground, Question, Remember, Words } from "../../parts";
import { n } from "../../PlanSketch";
import type { SceneDraw } from "../../types";

const [before, updated, cleaned] = facts.sizes;
const Grow = ({ y, label, pages, at, color, note }: { y: number; label: string; pages: number; at: number; color: string; note?: string }) => {
  const len = (pages / updated.pages) * 900;
  return (
    <G at={at}>
      <Write x={210} y={y + 48} size={42} at={at}>{label}</Write>
      <Stroke d={`M 560 ${y + 34} L ${560 + len} ${y + 33}`} w={46} color={color} at={at + 0.2} dur={0.9} />
      <Write x={600 + len} y={y + 48} size={40} at={at + 0.9}>{`${n(pages)} pages`}</Write>
      {note ? <Write x={585} y={y + 100} size={32} color={C.gray} at={at + 1}>{note}</Write> : null}
    </G>
  );
};

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3"), 0.42]]}>
        <Box x={260} y={560} w={190} h={160} at={c("o1")} color={C.green} />
        <Write x={355} y={780} size={36} color={C.gray} anchor="middle" at={c("o1", 0.3)}>last year</Write>
        <Box x={700} y={210} w={860} h={510} at={c("o2", 0.1)} color={C.orange} />
        <Write x={1130} y={780} size={36} color={C.gray} anchor="middle" at={c("o2", 0.4)}>today</Write>
        <Write x={1130} y={480} size={46} anchor="middle" at={c("o2", 0.6)}>the same 100,000 rows</Write>
      </G>
      <Punch at={c("o3", 0.4)} y={920}>and slower every day</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={104} weight={750} anchor="middle" at={c.start + 0.2} dur={1}>When VACUUM can't keep up</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1")}>bloat, and who is to blame</Write>
      <Words words={["Make it", "Keep it", "Blame it"]} at={(i) => c("i2", i * 0.33)} />
    </>
  ),
  size: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>It doesn't shrink</Title>
      <Grow y={270} label="at first" pages={before.pages} at={c("s1", 0.2)} color={C.green} />
      <Grow y={400} label="update all" pages={updated.pages} at={c("s2")} color={C.orange} note="half of it is dead" />
      <Grow y={570} label="VACUUM" pages={cleaned.pages} at={c("s3")} color={C.green} note="half of it is free, but the file is the same" />
      <Punch at={c("s4", 0.3)} y={880}>free, but only for this table</Punch>
      <Write x={960} y={950} size={36} color={C.gray} anchor="middle" at={c("s5", 0.3)}>only empty pages at the very end are cut off</Write>
    </>
  ),
  when: ({ c }) => (
    <>
      <Person x={330} y={300} s={0.75} hair="short" mood="smile" at={c("w1", 0.4)} label="autovacuum" />
      <Write x={620} y={330} size={40} color={C.gray} at={c("w2")}>once a minute: enough dead rows?</Write>
      <Write x={620} y={430} size={62} weight={650} color={C.lemon} at={c("w3", 0.2)}>50 + 20 % of the table</Write>
      <G at={c("w4")}>
        {[["1,000 rows", "250 dead", C.green, 60], ["100,000,000 rows", "20,000,050 dead", C.red, 640]].map(([a, b, color, len], i) => (
          <G key={String(a)}>
            <Write x={230} y={690 + i * 130} size={44} at={i ? c("w4", 0.5) : c("w4")}>{String(a)}</Write>
            <Stroke d={`M 730 ${675 + i * 130} L ${730 + Number(len)} ${674 + i * 130}`} w={34} color={String(color)} at={i ? c("w5", 0.1) : c("w4", 0.2)} />
            <Write x={760 + Number(len)} y={690 + i * 130} size={42} color={String(color)} at={i ? c("w5", 0.3) : c("w4", 0.3)}>{String(b)}</Write>
          </G>
        ))}
      </G>
      <Punch at={c("w5", 0.55)} y={990} color={C.red}>that's a late start</Punch>
    </>
  ),
  blocked: ({ c }) => (
    <>
      <Label x={180} y={230} w={360} h={120} color={C.green} at={c("b1")}>VACUUM</Label>
      <Write x={600} y={305} size={44} at={c("b2", 0.3)}>can anybody still see this?</Write>
      <G at={c("b3")}>
        <Person x={1540} y={290} s={0.8} hair="long" mood="flat" at={c("b3")} />
        <Write x={1540} y={530} size={36} color={C.gray} anchor="middle" at={c("b3", 0.3)}>opened this morning</Write>
      </G>
      <Arrow from={[200, 700]} to={[1720, 700]} color={C.gray} at={c("b4")} dur={1} />
      <Stroke d="M 480 650 L 480 750" color={C.lemon} w={7} at={c("b4", 0.15)} />
      <Write x={480} y={800} size={38} color={C.lemon} anchor="middle" at={c("b4", 0.2)}>the old photo</Write>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <Box key={i} x={560 + i * 150} y={600} w={110} h={76} r={8} color={C.red} at={c("b4", 0.45) + i * 0.12} seed={i + 1} />)}
      <Write x={1070} y={800} size={38} color={C.red} anchor="middle" at={c("b4", 0.75)}>died later: has to stay</Write>
      <Punch at={c("b5", 0.5)} y={970}>how many can go?</Punch>
    </>
  ),
  tune: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>What you can do</Title>
      <NumberedList y={380} x={330} items={[{ at: c("t2"), head: "Start earlier on big tables", sub: "autovacuum_vacuum_scale_factor = 0.01" }, { at: c("t3"), head: "End old transactions", sub: "look for the oldest xact_start in pg_stat_activity" }, { at: c("t4"), head: "Careful with VACUUM FULL", sub: "smaller file, but nobody can use the table meanwhile" }]} />
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["You delete 90 percent of a table.", "How much space does the disk get back?"]} answers={[{ at: c("a1"), head: "Probably almost nothing", sub: "what's left is spread over all the pages" }, { at: c("a2"), head: "It's free for new rows", sub: "in the same table" }, { at: c("a3"), head: "To get it back, rebuild", sub: "VACUUM FULL, or a tool like pg_repack" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Autovacuum makes your disk busy.", "Should you turn it off?"]} answers={[{ at: c("c1"), head: "No", sub: "the dirty dishes are still there" }, { at: c("c2"), head: "Let it run more often", sub: "less to do each time" }]} />,
  play: ({ c }) => <Playground c={c} commands={["UPDATE people SET city = 0;", "pg_stat_user_tables", "VACUUM people;"]} />,
  remember: ({ c }) => <Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "VACUUM frees space, the file stays" }, { at: "m2", text: "20 percent is late for a big table" }, { at: "m3", text: "One old transaction blocks the cleaning" }, { at: "m4", text: "Clean often, and a little" }]} />,
};
