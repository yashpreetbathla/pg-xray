import { Arrow, Box, C, Chip, G, Label, Person, Punch, Stroke, Write } from "../../ink";
import { Playground, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

const Server = ({ x, y, at, name, sub, color = C.bone, rows = [] }: { x: number; y: number; at: number; name: string; sub?: string; color?: string; rows?: { name: string; at: number; color?: string }[] }) => (
  <G>
    <Box x={x} y={y} w={420} h={330} at={at} color={color} />
    {name ? <Write x={x + 210} y={y - 24} size={44} weight={650} color={color} anchor="middle" at={at + 0.2}>{name}</Write> : null}
    {sub ? <Write x={x + 210} y={y + 380} size={34} color={C.gray} anchor="middle" at={at + 0.5}>{sub}</Write> : null}
    {rows.map((r, i) => <Write key={r.name + i} x={x + 50} y={y + 70 + i * 58} size={40} color={r.color ?? C.bone} at={r.at}>{r.name}</Write>)}
  </G>
);
/** notes travelling from one server to the other */
const River = ({ from, to, y, at, count, every = 0.9, color = C.lemon, label = "note" }: { from: number; to: number; y: number; at: number; count: number; every?: number; color?: string; label?: string }) => (
  <>{Array.from({ length: count }, (_, i) => <Chip key={i} k={[[at + i * every, from, y], [at + i * every + 1.4, to, y]]} at={at + i * every} out={at + i * every + 1.2} color={color} size={30}>{label}</Chip>)}</>
);
const flame = (x: number, y: number, s: number) => `M ${x} ${y} C ${x - 40 * s} ${y - 40 * s} ${x - 10 * s} ${y - 70 * s} ${x - 6 * s} ${y - 120 * s} C ${x + 30 * s} ${y - 90 * s} ${x + 50 * s} ${y - 40 * s} ${x} ${y}`;

const OLD = ["ada", "grace", "ken"];

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o3", 0.5), 0.42]]}>
        <Server x={320} y={360} at={0.3} name="" sub="your server" rows={OLD.map((n, i) => ({ name: n, at: 0.7 + i * 0.1 }))} />
        {[0, 1, 2, 3, 4].map((i) => <Stroke key={i} d={flame(360 + i * 85, 360 + (i % 2) * 14, 1 + (i % 3) * 0.25)} color={i % 2 ? C.orange : C.red} w={5} at={c("o1", 0.35) + i * 0.12} />)}
        <Server x={1180} y={360} at={c("o2", 0.35)} name="" sub="another city" color={C.green} rows={OLD.map((n, i) => ({ name: n, at: c("o3") + i * 0.2 }))} />
        <Arrow from={[770, 520]} to={[1160, 520]} color={C.gray} at={c("o2")} />
        <Write x={965} y={490} size={36} color={C.gray} anchor="middle" at={c("o2", 0.05)}>1 minute later</Write>
      </G>
      <Punch at={c("o3", 0.7)} y={920}>how?</Punch>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={118} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>Sending the notes away</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i3")}>replication</Write>
      <Words words={["The notes", "The copy", "The changes"]} at={(i) => c("i2", 0.2 + i * 0.25)} />
    </>
  ),
  stream: ({ c }) => (
    <>
      <Server x={230} y={300} at={c("s1")} name="primary" rows={[...OLD.map((n, i) => ({ name: n, at: c("s1") + 0.4 + i * 0.1 })), { name: "linus", at: c("s3", 0.1), color: C.lemon }]} />
      <Server x={1270} y={300} at={c("s1", 0.55)} name="standby" color={C.blue} rows={[...OLD.map((n, i) => ({ name: n, at: c("s2", 0.5) + i * 0.2 })), { name: "linus", at: c("s3", 0.85), color: C.lemon }]} />
      <G at={c("s2")} o={[[c("s3"), 0]]}><Arrow from={[670, 420]} to={[1250, 420]} color={C.gray} at={c("s2", 0.3)} dur={1} /><Write x={960} y={400} size={36} color={C.gray} anchor="middle" at={c("s2", 0.35)}>all the files, once</Write></G>
      <River from={730} to={1200} y={480} at={c("s3", 0.2)} count={9} every={1.1} />
      <G at={c("s4")}>
        <Write x={960} y={770} size={42} anchor="middle" at={c("s4", 0.1)}>after a crash: repeat the notes, then stop</Write>
        <Write x={960} y={832} size={42} color={C.blue} anchor="middle" at={c("s4", 0.5)}>a standby: repeat the notes, never stop</Write>
      </G>
      <Punch at={c("s5", 0.2)} y={960}>what exactly travels?</Punch>
    </>
  ),
  standby: ({ c }) => (
    <>
      <Server x={230} y={330} at={c.start} name="primary" sub="changes" />
      <Server x={1270} y={330} at={c.start + 0.2} name="standby" color={C.blue} sub="only repeats" />
      <River from={730} to={1200} y={440} at={c("y1")} count={8} every={1.4} />
      <G at={c("y1", 0.7)}>
        <Label x={1310} y={400} w={340} h={90} size={36} color={C.green} at={c("y2")}>big report</Label>
        <Label x={1310} y={520} w={340} h={90} size={36} color={C.green} at={c("y2", 0.3)}>search</Label>
      </G>
      <Label x={270} y={450} w={340} h={90} size={36} at={c("y2", 0.65)}>less to do</Label>
      <Punch at={c("y3", 0.1)} y={910}>can you change something here?</Punch>
    </>
  ),
  late: ({ c }) => (
    <>
      <Server x={230} y={270} at={c.start} name="primary" rows={[{ name: "note 1", at: c("l1") }, { name: "note 2", at: c("l1", 0.2) }, { name: "note 3", at: c("l1", 0.4), color: C.orange }]} />
      <Server x={1270} y={270} at={c.start + 0.2} name="standby" color={C.blue} rows={[{ name: "note 1", at: c("l1", 0.3) }, { name: "note 2", at: c("l1", 0.6) }, { name: "note 3", at: c("l3", 0.7), color: C.green }]} />
      <Write x={960} y={330} size={38} color={C.gray} anchor="middle" at={c("l1", 0.7)}>a few milliseconds</Write>
      <G at={c("l2")} out={c("l3")}>
        <Stroke d="M 230 270 L 650 600 M 650 270 L 230 600" color={C.red} w={8} at={c("l2", 0.2)} />
        <Write x={960} y={450} size={44} color={C.red} anchor="middle" at={c("l2", 0.65)}>note 3 is lost</Write>
      </G>
      <G at={c("l3")}>
        <Chip k={[[c("l3", 0.4), 730, 440], [c("l3", 0.7), 1200, 440]]} at={c("l3", 0.4)} out={c("l3", 0.72)} color={C.lemon} size={32}>note 3</Chip>
        <Chip k={[[c("l3", 0.75), 1200, 520], [c("l3", 0.98), 730, 520]]} at={c("l3", 0.75)} color={C.green} size={32}>got it</Chip>
        <Write x={440} y={700} size={48} weight={650} color={C.green} anchor="middle" at={c("l3", 0.98)}>saved</Write>
      </G>
      <G at={c("l4")}>
        <Arrow from={[690, 760]} to={[1230, 760]} color={C.orange} at={c("l4", 0.35)} dur={0.8} />
        <Arrow from={[1230, 800]} to={[690, 800]} color={C.orange} at={c("l4", 0.7)} dur={0.8} />
        <Write x={960} y={735} size={36} color={C.orange} anchor="middle" at={c("l4", 0.4)}>every commit</Write>
      </G>
      <Punch at={c("l5", 0.55)} y={960}>so take at least two standbys</Punch>
    </>
  ),
  changes: ({ c }) => (
    <>
      <Label x={740} y={200} w={440} h={120} color={C.lemon} at={c("c1")}>the notes</Label>
      <Arrow from={[840, 330]} to={[500, 440]} color={C.blue} at={c("c1", 0.5)} />
      <Arrow from={[1080, 330]} to={[1420, 440]} color={C.green} at={c("c2", 0.4)} />
      <G o={[[c("c2"), 0.42]]}>
        <Box x={230} y={460} w={540} h={250} color={C.blue} at={c("c1", 0.5)} />
        <Write x={270} y={530} size={38} color={C.blue} at={c("c1", 0.55)}>pages, byte for byte</Write>
        <Write x={270} y={600} size={34} mono color={C.gray} at={c("c1", 0.7)}>page 0: 9d 3f 00 18 …</Write>
        <Write x={270} y={660} size={34} color={C.gray} at={c("c1", 0.8)}>same version, whole server</Write>
      </G>
      <G at={c("c2", 0.4)}>
        <Box x={1150} y={460} w={540} h={250} color={C.green} at={c("c2", 0.4)} />
        <Write x={1190} y={530} size={38} color={C.green} at={c("c2", 0.45)}>changes, as rows</Write>
        <Write x={1190} y={600} size={36} at={c("c2", 0.7)}>added: linus, 60</Write>
        <Write x={1190} y={660} size={36} at={c("c2", 0.85)}>changed: ada, 11</Write>
      </G>
      <G at={c("c4")}>
        <Arrow from={[1330, 720]} to={[1230, 800]} color={C.gray} at={c("c4", 0.3)} />
        <Arrow from={[1510, 720]} to={[1610, 800]} color={C.gray} at={c("c4", 0.65)} />
        <Label x={1000} y={810} w={400} h={84} size={34} at={c("c4", 0.35)}>a newer Postgres</Label>
        <Label x={1440} y={810} w={400} h={84} size={34} at={c("c4", 0.7)}>another system</Label>
      </G>
      <Punch at={c("c3", 0.7)} y={1000}>logical decoding</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["The standby was off for a week.", "Can it catch up?"]} answers={[{ at: c("a1"), head: "Only if the notes are still there", sub: "every single one since then" }, { at: c("a2"), head: "A replication slot keeps them", sub: "but it can fill the disk" }, { at: c("a3"), head: "Give the slot a limit", sub: "max_slot_wal_keep_size" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Somebody deletes the wrong table.", "Does the standby save you?"]} answers={[{ at: c("b1"), head: "No, it repeats that, too", sub: "a moment later it's gone on both" }, { at: c("b2"), head: "You need a backup, and the notes", sub: "since the backup" }, { at: c("b3"), head: "Repeat, and stop just before", sub: "point-in-time recovery" }]} />,
  play: ({ c }) => <Playground c={c} commands={["pg_current_wal_lsn()", "pg_walfile_name(…)", "pg_replication_slots"]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four things to remember" titleAt="m0" items={[{ at: "m1", text: "A standby repeats, and never stops" }, { at: "m2", text: "Read from it, but don't change it" }, { at: "m3", text: "It's a little late, unless you wait" }, { at: "m4", text: "A standby is not a backup" }]} /></G>
      <G at={c("m5")}>
        <Person x={340} y={330} s={0.9} hair="bun" mood="smile" at={c("m5")} />
        <Label x={700} y={330} w={420} h={110} color={C.lemon} at={c("m5", 0.45)}>ada   10</Label>
        {["written", "found", "changed", "locked", "cleaned", "frozen", "sent away"].map((w, i) => <Write key={w} x={700 + (i % 4) * 250} y={550 + Math.floor(i / 4) * 80} size={44} color={i === 6 ? C.green : C.bone} at={c("m6", 0.32 + i * 0.085)}>{w}</Write>)}
        <Punch at={c("m7", 0.2)} y={860} size={72}>now break something</Punch>
      </G>
    </>
  ),
};
