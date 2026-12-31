import { Arrow, Box, C, Chip, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { Note, Playground, Plug, Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

/** Memory above the line, disk below: the picture every scene in this film shares. */
const Split = ({ at }: { at: number }) => (
  <>
    <Write x={110} y={290} size={40} color={C.gray} at={at}>memory</Write>
    <Stroke d="M 90 560 Q 900 553 1830 561" color="#4A4A44" at={at} dur={0.9} />
    <Write x={110} y={640} size={40} color={C.gray} at={at + 0.3}>disk</Write>
  </>
);

const Page = ({ x, y, at, rows, label, freshAt, color = C.bone }: { x: number; y: number; at: number; rows: string[]; label?: string; freshAt?: number; color?: string }) => (
  <G>
    <Box x={x} y={y} w={340} h={230} at={at} color={color} />
    {rows.map((r, i) => <Write key={r} x={x + 40} y={y + 62 + i * 46} size={36} at={at + 0.3 + i * 0.1} color={color}>{r}</Write>)}
    {freshAt !== undefined ? <Write x={x + 40} y={y + 62 + rows.length * 46} size={36} color={C.lemon} at={freshAt}>linus</Write> : null}
    {label ? <Write x={x + 360} y={y + 40} size={32} color={C.gray} at={at + 0.4}>{label}</Write> : null}
  </G>
);

const OLD = ["ada", "grace", "edsger"];

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <G o={[[c("o4"), 0.42]]}>
        <Person x={300} y={330} s={0.9} hair="short" mood="flat" at={0.3} />
        <Label x={520} y={350} w={380} h={120} color={C.green} at={c("o1", 0.55)}>saved</Label>
        <Plug x={1230} y={410} at={c("o2", 0.4)} />
        <Box x={560} y={660} w={640} h={150} at={c("o3")} color={C.gray} />
        <Write x={880} y={750} size={44} anchor="middle" color={C.red} at={c("o3", 0.55)}>your row isn't here</Write>
        <Write x={1230} y={750} size={36} color={C.gray} at={c("o3", 0.2)}>the table file</Write>
      </G>
      <Punch at={c("o4", 0.5)} y={910}>and still, it comes back</Punch>
      <Write x={960} y={1000} size={56} weight={650} anchor="middle" at={c("o5")}>how?</Write>
    </>
  ),

  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={110} weight={750} anchor="middle" at={c.start + 0.2} dur={1}>The note before the change</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.4)}>how Postgres survives a power cut</Write>
      <Words words={["The note", "The crash", "The cost"]} at={(i) => c("i3") + i * 0.9} />
    </>
  ),

  why: ({ c }) => (
    <>
      <Split at={c.start + 0.1} />
      <G o={[[c("w3", 0.5), 0.15], [c("w4"), 1]]}>
        <Page x={420} y={250} at={c("w1")} rows={OLD} freshAt={c("w1", 0.4)} label="fast" />
      </G>
      <Page x={420} y={640} at={c("w2")} rows={OLD} label="still old" color={C.gray} />
      <G at={c("w3")} out={c("w4")}>
        <Plug x={1330} y={350} at={c("w3", 0.3)} />
        <Write x={1330} y={510} size={44} color={C.red} anchor="middle" at={c("w3", 0.65)}>memory forgets</Write>
      </G>
      <G at={c("w4")}>
        <Arrow from={[590, 492]} to={[590, 628]} color={C.orange} at={c("w4", 0.4)} />
        <Write x={620} y={538} size={36} color={C.orange} at={c("w4", 0.55)}>every time?</Write>
      </G>
      <G at={c("w5")}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const x = 1000 + (i % 5) * 158;
          const y = 640 + Math.floor(i / 5) * 128;
          const hit = [1, 9, 5].indexOf(i);
          return (
            <G key={i}>
              <Box x={x} y={y} w={136} h={104} r={10} at={c("w5", 0.3) + i * 0.06} color={C.gray} seed={i + 1} />
              {hit >= 0 ? <Box x={x} y={y} w={136} h={104} r={10} at={c("w6", 0.45) + hit * 0.75} color={C.orange} seed={i + 1} /> : null}
              {hit >= 0 ? <Write x={x + 68} y={y + 64} size={34} anchor="middle" color={C.orange} at={c("w6", 0.45) + hit * 0.75}>8 KB</Write> : null}
            </G>
          );
        })}
      </G>
      <Punch at={c("w6", 0.88)} y={1000} color={C.red}>that's slow</Punch>
    </>
  ),

  picture: ({ c }) => (
    <>
      <Person x={960} y={300} s={0.85} hair="glasses" mood="smile" at={c("b1")} />
      <G o={[[c("b3"), 0.42], [c("b4"), 1]]}>
        <Box x={180} y={360} w={520} h={420} r={18} at={c("b2")} />
        <Stroke d="M 440 364 Q 436 570 441 776" at={c("b2", 0.2)} />
        {[0, 1, 2, 3].map((i) => <Stroke key={i} d={`M 220 ${440 + i * 60} L 400 ${440 + i * 60} M 480 ${440 + i * 60} L 660 ${440 + i * 60}`} color={C.gray} at={c("b2", 0.4) + i * 0.1} />)}
        {[0, 1].map((i) => <Stroke key={i} d={`M 220 ${680 + i * 50} L 400 ${680 + i * 50}`} color={C.lemon} at={c("b4", 0.45) + i * 0.4} />)}
        <Write x={440} y={850} size={40} anchor="middle" at={c("b2", 0.1)}>the big book</Write>
        <Write x={440} y={900} size={34} color={C.gray} anchor="middle" at={c("b2", 0.65)}>complete, but slow</Write>
      </G>
      <G o={[[c("b4"), 0.42], [c("b5"), 1]]}>
        <Box x={1290} y={400} w={330} h={380} r={14} at={c("b3", 0.1)} color={C.lemon} />
        {["1 coffee", "2 rolls", "1 tea"].map((s, i) => <Write key={s} x={1330} y={480 + i * 74} size={42} at={c("b3", 0.5) + i * 0.5}>{s}</Write>)}
        <Write x={1455} y={850} size={40} anchor="middle" color={C.lemon} at={c("b3", 0.2)}>the notebook</Write>
        <Write x={1455} y={900} size={34} color={C.gray} anchor="middle" at={c("b3", 0.7)}>one quick line</Write>
      </G>
      <Arrow from={[1270, 640]} to={[720, 640]} bend={-90} color={C.lemon} at={c("b4", 0.2)} dur={0.9} />
      <Punch at={c("b5", 0.5)} y={1000}>everything is in the notebook</Punch>
    </>
  ),

  note: ({ c }) => (
    <>
      <Split at={c.start + 0.1} />
      <Write x={960} y={185} size={48} anchor="middle" weight={650} color={C.lemon} at={c("n1", 0.45)}>the write-ahead log: WAL</Write>
      <Page x={330} y={270} at={c("n2") - 0.4} rows={OLD} freshAt={c("n2", 0.55)} />
      <Page x={330} y={640} at={c("n2") - 0.2} rows={OLD} color={C.gray} freshAt={c("n6", 0.45)} label="table file" />
      <G>
        <Box x={1060} y={640} w={720} h={250} at={c("n1", 0.5)} color={C.lemon} />
        <Write x={1060} y={940} size={34} color={C.gray} at={c("n1", 0.7)}>the notebook, on the disk</Write>
      </G>
      <G at={c("n3")} out={c("n4", 0.72)}>
        <Note x={1090} y={300} w={660} at={c("n3", 0.2)} text="page 0, slot 6: linus" color={C.lemon} />
      </G>
      <G at={c("n4")} out={c("n4", 0.72)}>
        <Note x={1090} y={385} w={660} at={c("n4", 0.05)} text="commit" color={C.green} />
      </G>
      <G at={c("n4", 0.5)}>
        <Arrow from={[1420, 470]} to={[1420, 628]} color={C.lemon} at={c("n4", 0.5)} />
        <Note x={1090} y={670} w={660} at={c("n4", 0.68)} text="page 0, slot 6: linus" color={C.lemon} />
        <Note x={1090} y={755} w={660} at={c("n4", 0.8)} text="commit" color={C.green} />
      </G>
      <Chip k={[[c("n5"), 1420, 850], [c("n5") + 0.9, 880, 390]]} at={c("n5", 0.4)} color={C.green} size={40}>saved</Chip>
      <Arrow from={[500, 512]} to={[500, 628]} color={C.gray} at={c("n6", 0.25)} />
      <Write x={530} y={600} size={34} color={C.gray} at={c("n6", 0.35)}>later</Write>
      <Punch at={c("n7", 0.1)} y={1030}>one row, one note?</Punch>
    </>
  ),

  crash: ({ c }) => (
    <>
      <Split at={c.start} />
      <G o={[[c("c1", 0.6), 0]]}><Page x={330} y={270} at={-9} rows={OLD} freshAt={-9} /></G>
      <Page x={330} y={640} at={-9} rows={OLD} color={C.gray} label="table file" />
      <Box x={1060} y={640} w={720} h={250} color={C.lemon} />
      <Note x={1090} y={670} w={660} text="page 0, slot 6: linus" color={C.lemon} />
      <Note x={1090} y={755} w={660} text="commit" color={C.green} />
      <Plug x={960} y={380} at={c("c1", 0.2)} out={c("c3")} />
      <Write x={500} y={400} size={44} color={C.red} anchor="middle" at={c("c2")}>{"gone"}</Write>
      <G at={c("c3")}>
        <G o={[[c("c3") - 0.1, 0], [c("c3"), 1]]}>
          <rect x={300} y={262} width={420} height={250} fill="#000" />
          <Page x={330} y={270} at={c("c3", 0.15)} rows={OLD} freshAt={c("c4", 0.5)} label="read from the file" />
        </G>
        <Arrow from={[500, 628]} to={[500, 512]} color={C.gray} at={c("c3", 0.1)} />
        <Arrow from={[1300, 660]} to={[690, 440]} bend={-110} color={C.lemon} at={c("c4")} dur={0.9} />
        <Write x={1120} y={420} size={42} color={C.lemon} at={c("c3", 0.6)}>repeat every note</Write>
      </G>
      <Punch at={c("c5")} y={1010}>linus is back</Punch>
    </>
  ),

  promise: ({ c }) => (
    <>
      <G o={[[c("e3"), 0.42]]}>
        <Person x={430} y={380} s={1} hair="long" mood="sad" at={c.start + 0.2} />
        <Write x={430} y={720} size={40} color={C.gray} anchor="middle" at={c("e1")}>lost?</Write>
        <Write x={760} y={440} size={56} at={c("e2")}>Postgres never said:</Write>
        <Label x={1370} y={375} w={280} h={100} color={C.green} at={c("e2", 0.7)}>saved</Label>
        <Stroke d="M 1350 480 Q 1510 420 1670 372" color={C.red} w={6} at={c("e2", 0.85)} />
      </G>
      <Punch at={c("e3")} y={850} size={66}>saved = the note is on the disk</Punch>
    </>
  ),

  checkpoint: ({ c }) => {
    const x0 = 170;
    const at = (i: number) => c("k1") + i * 0.16;
    return (
      <>
        <Title at={c.start + 0.1}>The pages catch up</Title>
        <G>
          {Array.from({ length: 14 }, (_, i) => (
            <G key={i} o={i < 9 ? [[c("k4", 0.55), 0.25]] : []}>
              <Box x={x0 + i * 114} y={330} w={96} h={84} r={8} at={i < 9 ? at(i) : c("k4", 0.1) + (i - 9) * 0.35} color={i < 9 ? C.bone : C.lemon} seed={i + 2} />
              <Write x={x0 + 48 + i * 114} y={382} size={30} anchor="middle" color={i < 9 ? C.bone : C.lemon} at={(i < 9 ? at(i) : c("k4", 0.1) + (i - 9) * 0.35) + 0.1}>note</Write>
            </G>
          ))}
        </G>
        <G at={c("k3")}>
          <Stroke d={`M ${x0 + 9 * 114 - 9} 290 L ${x0 + 9 * 114 - 8} 470`} color={C.green} w={7} at={c("k3", 0.6)} />
          <Write x={x0 + 9 * 114 - 30} y={500} size={44} weight={650} color={C.green} anchor="end" at={c("k3", 0.7)}>checkpoint</Write>
        </G>
        {[0, 1, 2].map((i) => (
          <G key={i}>
            <Box x={280 + i * 250} y={620} w={190} h={110} at={c("k2") + i * 0.2} color={C.orange} />
            <Write x={375 + i * 250} y={688} size={36} anchor="middle" color={C.orange} at={c("k2") + 0.2 + i * 0.2}>changed</Write>
            <Arrow from={[375 + i * 250, 740]} to={[375 + i * 250, 830]} color={C.green} at={c("k3", 0.15) + i * 0.25} />
            <Box x={280 + i * 250} y={842} w={190} h={110} at={c("k3", 0.25) + i * 0.25} color={C.green} />
            <Write x={375 + i * 250} y={910} size={36} anchor="middle" color={C.green} at={c("k3", 0.3) + i * 0.25}>on disk</Write>
          </G>
        ))}
        <G at={c("k4")}>
          <Arrow from={[1330, 640]} to={[1262, 432]} bend={-24} color={C.lemon} at={c("k4", 0.15)} />
          <Write x={1190} y={700} size={44} color={C.lemon} at={c("k4", 0.2)}>after a crash, start here</Write>
          <Write x={1190} y={760} size={36} color={C.gray} at={c("k4", 0.6)}>older notes aren't needed for this</Write>
        </G>
      </>
    );
  },

  cost: ({ c }) => (
    <>
      <Title at={c.start + 0.1}>The torn page</Title>
      <G out={c("t5")}>
        <Box x={330} y={330} w={420} h={480} at={c("t2")} />
        <Write x={540} y={300} size={36} color={C.gray} anchor="middle" at={c("t2", 0.1)}>8 KB</Write>
        <G at={c("t2", 0.6)}>
          <Stroke d="M 332 570 L 748 571" color={C.gray} at={c("t2", 0.6)} />
          <Write x={790} y={460} size={36} color={C.gray} at={c("t2", 0.7)}>4 KB</Write>
          <Write x={790} y={700} size={36} color={C.gray} at={c("t2", 0.8)}>4 KB</Write>
        </G>
        <G at={c("t3")}>
          <rect x={336} y={336} width={408} height={230} fill={C.green} opacity={0.18} />
          <Write x={540} y={468} size={56} anchor="middle" color={C.green} at={c("t3", 0.4)}>new</Write>
          <Write x={540} y={708} size={56} anchor="middle" color={C.gray} at={c("t3", 0.6)}>old</Write>
          <Stroke d="M 322 572 L 380 552 L 430 590 L 490 554 L 550 588 L 610 552 L 670 590 L 758 566" color={C.red} w={6} at={c("t3", 0.8)} />
        </G>
        <G at={c("t4")}>
          <Note x={1080} y={500} w={620} at={c("t4")} text="slot 6: linus" color={C.lemon} />
          <Write x={1390} y={640} size={44} color={C.red} anchor="middle" at={c("t4", 0.4)}>too small to repair a page</Write>
        </G>
      </G>
      <G at={c("t5")}>
        <Box x={330} y={330} w={420} h={480} at={c("t5")} />
        {["ada", "grace", "edsger", "barbara", "ken"].map((n, i) => <Write key={n} x={380} y={740 - i * 62} size={40} at={c("t5") + 0.3 + i * 0.08}>{n}</Write>)}
        <Arrow from={[770, 570]} to={[1060, 570]} color={C.lemon} at={c("t5", 0.6)} dur={0.8} />
        <Box x={1080} y={300} w={640} h={560} at={c("t5", 0.6)} color={C.lemon} />
        <Write x={1400} y={920} size={36} color={C.gray} anchor="middle" at={c("t5", 0.65)}>the notebook</Write>
        <Box x={1130} y={410} w={340} h={390} at={c("t5", 0.72)} />
        {["ada", "grace", "edsger", "barbara", "ken"].map((n, i) => <Write key={n} x={1170} y={742 - i * 52} size={34} at={c("t5", 0.76) + i * 0.08}>{n}</Write>)}
        <Write x={1500} y={600} size={36} color={C.lemon} at={c("t5", 0.8)}>the whole</Write>
        <Write x={1500} y={648} size={36} color={C.lemon} at={c("t5", 0.84)}>page</Write>
      </G>
      <Punch at={c("t6", 0.1)} y={1015}>same update: cheap, or very expensive</Punch>
    </>
  ),

  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["“Don't wait for the disk on commit.”", "What can go wrong?"]} answers={[{ at: c("r1"), head: "The last commits can be missing", sub: "after a crash, even though they were “saved”" }, { at: c("r2"), head: "But the table isn't broken", sub: "the notes that survived are in order" }, { at: c("r3"), head: "Page views: fine. Money: no", sub: "the setting is synchronous_commit = off" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Your server writes too much WAL.", "What do you check first?"]} answers={[{ at: c("s1"), head: "How often it checkpoints", sub: "checkpoint_timeout and max_wal_size" }, { at: c("s2"), head: "Each one brings back page copies", sub: "once per page that changes" }, { at: c("s3"), head: "Fewer checkpoints, fewer copies", sub: "but a longer restart after a crash" }]} />,

  play: ({ c }) => <Playground c={c} commands={["UPDATE … WHERE id <= 3;", "BEGIN; … ROLLBACK;", "VACUUM users;"]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m6") - 0.2}>
        <Remember c={c} title="Five things to remember" titleAt="m0" items={[{ at: "m1", text: "The note comes first, the page later" }, { at: "m2", text: "Saved = the note is on the disk" }, { at: "m3", text: "After a crash, repeat the notes" }, { at: "m4", text: "At a checkpoint, the pages catch up" }, { at: "m5", text: "The next change copies the whole page" }]} />
      </G>
      <G at={c("m6")}>
        <Label x={260} y={420} w={440} h={180} at={c("m6")} size={50}>your server</Label>
        <Label x={1220} y={420} w={440} h={180} at={c("m6", 0.6)} size={50} color={C.lemon}>its copy</Label>
        <Arrow from={[720, 510]} to={[1200, 510]} color={C.gray} at={c("m6", 0.3)} />
        {[0, 1, 2, 3, 4].map((i) => <Chip key={i} k={[[c("m6", 0.4) + i * 0.8, 740, 460], [c("m6", 0.4) + i * 0.8 + 1.6, 1180, 460]]} at={c("m6", 0.4) + i * 0.8} out={c("m6", 0.4) + i * 0.8 + 1.5} color={C.lemon}>note</Chip>)}
        <Punch at={c("m7")} y={800}>replication: another story</Punch>
      </G>
    </>
  ),
};
