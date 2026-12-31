import { Arrow, Box, C, Chip, G, Label, Person, Punch, Stroke, Title, Write } from "../../ink";
import { Question, Remember, Words } from "../../parts";
import type { SceneDraw } from "../../types";

/** The desk is memory: a few sheets lie on it, and at `off` somebody clears it. */
const Desk = ({ x, y, at, papersAt = at + 0.6, off }: { x: number; y: number; at: number; papersAt?: number; off?: number }) => (
  <G>
    <Stroke d={`M ${x} ${y} Q ${x + 280} ${y - 5} ${x + 560} ${y + 1}`} w={5} at={at} />
    <Stroke d={`M ${x + 50} ${y + 4} L ${x + 44} ${y + 210} M ${x + 510} ${y + 4} L ${x + 516} ${y + 210}`} at={at + 0.3} />
    <G out={off}>
      {[0, 1, 2].map((i) => (
        <G key={i}>
          <Box x={x + 60 + i * 160} y={y - 126} w={104} h={112} r={6} at={papersAt + i * 0.25} seed={i + 1} color={C.lemon} />
          {[0, 1, 2].map((k) => <Stroke key={k} d={`M ${x + 78 + i * 160} ${y - 98 + k * 26} L ${x + 146 + i * 160} ${y - 98 + k * 26}`} color={C.lemon} w={2.4} at={papersAt + 0.3 + i * 0.25 + k * 0.05} dur={0.25} />)}
        </G>
      ))}
    </G>
  </G>
);

const Shelf = ({ x, y, w = 560, at }: { x: number; y: number; w?: number; at: number }) => (
  <G>
    <Stroke d={`M ${x} ${y} L ${x + 1} ${y + 440} M ${x + w} ${y} L ${x + w - 1} ${y + 440}`} at={at} />
    {[0, 1, 2].map((r) => (
      <G key={r}>
        <Stroke d={`M ${x} ${y + 140 + r * 146} Q ${x + w / 2} ${y + 136 + r * 146} ${x + w} ${y + 141 + r * 146}`} at={at + 0.2 + r * 0.15} />
        {Array.from({ length: Math.floor((w - 30) / 28) }, (_, i) => <Stroke key={i} d={`M ${x + 22 + i * 28} ${y + 134 + r * 146} L ${x + 22 + i * 28 + ((i * 5 + r) % 5) - 2} ${y + 48 + r * 146 + ((i * 17 + r * 7) % 34)}`} w={7} color={(i * 7 + r * 5) % 11 === 0 ? C.lemon : "#6B6A62"} at={at + 0.4 + r * 0.2 + i * 0.03} dur={0.25} />)}
      </G>
    ))}
  </G>
);

export const scenes: Record<string, SceneDraw> = {
  open: ({ c }) => (
    <>
      <Desk x={220} y={560} at={c("o1", 0.3)} off={c("o2", 0.75)} />
      <Shelf x={1140} y={330} at={c("o1", 0.6)} />
      <G at={c("o2")}>
        <Write x={500} y={250} size={56} weight={650} anchor="middle" color={C.lemon} at={c("o2", 0.1)}>fast</Write>
        <Write x={500} y={860} size={44} anchor="middle" color={C.red} at={c("o2", 0.7)}>no power: all gone</Write>
      </G>
      <G at={c("o3")}>
        <Write x={1420} y={250} size={56} weight={650} anchor="middle" color={C.blue} at={c("o3", 0.2)}>slower</Write>
        <Write x={1420} y={860} size={44} anchor="middle" color={C.green} at={c("o3", 0.7)}>it remembers</Write>
      </G>
    </>
  ),
  title: ({ c }) => (
    <>
      <Write x={960} y={390} size={128} weight={750} anchor="middle" at={c.start + 0.2} dur={0.9}>The first words</Write>
      <Write x={960} y={480} size={42} color={C.gray} anchor="middle" at={c("i1", 0.3)}>before we look inside Postgres</Write>
      <Words words={["Memory and disk", "Bytes", "The server"]} at={(i) => c("i2", 0.25) + i * 1.1} />
    </>
  ),
  memory: ({ c }) => (
    <>
      <G o={[[c("a3"), 0.35], [c("a5"), 1]]}>
        <Write x={500} y={230} size={64} weight={700} anchor="middle" color={C.lemon} at={c("a1", 0.12)}>memory</Write>
        <Desk x={220} y={540} at={c("a1", 0.35)} papersAt={c("a1", 0.6)} off={c("a2", 0.7)} />
        <Write x={500} y={820} size={42} anchor="middle" at={c("a5", 0.3)}>fast, and forgets</Write>
      </G>
      <G>
        <Write x={1420} y={230} size={64} weight={700} anchor="middle" color={C.blue} at={c("a3", 0.08)}>disk</Write>
        <Shelf x={1140} y={290} at={c("a3", 0.25)} />
        <Write x={1420} y={820} size={42} anchor="middle" at={c("a5", 0.65)}>slower, and remembers</Write>
      </G>
      <G at={c("a4")} out={c("a5")}>
        <Arrow from={[820, 560]} to={[1110, 560]} bend={-60} color={C.orange} at={c("a4", 0.1)} dur={1.6} />
        <Write x={965} y={640} size={38} anchor="middle" color={C.orange} at={c("a4", 0.5)}>get up, and walk</Write>
      </G>
    </>
  ),
  bytes: ({ c }) => (
    <>
      <Title at={c("b1")}>How much is it?</Title>
      <G o={[[c("b3"), 0.42]]}>
        {["a", "d", "a"].map((l, i) => (
          <G key={i}>
            <Box x={260 + i * 190} y={300} w={150} h={150} at={c("b2", 0.12) + i * 0.4} color={C.lemon} seed={i + 1} />
            <Write x={335 + i * 190} y={402} size={84} anchor="middle" color={C.lemon} at={c("b2", 0.2) + i * 0.4}>{l}</Write>
            <Write x={335 + i * 190} y={502} size={32} anchor="middle" color={C.gray} at={c("b2", 0.3) + i * 0.4}>1 byte</Write>
          </G>
        ))}
        <Write x={890} y={402} size={64} at={c("b2", 0.82)}>= 3 bytes</Write>
      </G>
      <G at={c("b3")} o={[[c("b4"), 0.42]]}>
        <Write x={260} y={650} size={52} weight={650} color={C.green} at={c("b3", 0.3)}>1 kilobyte</Write>
        <Write x={620} y={650} size={42} at={c("b3", 0.1)}>about 1,000 bytes</Write>
        <Box x={1130} y={590} w={130} h={86} r={8} at={c("b3", 0.65)} color={C.green} />
        <Stroke d="M 1134 596 L 1195 640 L 1256 596" color={C.green} at={c("b3", 0.7)} />
        <Write x={1300} y={650} size={42} color={C.gray} at={c("b3", 0.75)}>a short email</Write>
      </G>
      <G at={c("b4")}>
        <Write x={260} y={810} size={52} weight={650} color={C.blue} at={c("b4", 0.4)}>1 megabyte</Write>
        <Write x={620} y={810} size={42} at={c("b4", 0.1)}>about 1,000 kilobytes</Write>
        <Box x={1140} y={744} w={84} h={108} r={6} at={c("b4", 0.65)} color={C.blue} />
        <Stroke d="M 1224 750 L 1252 764 L 1252 866 L 1224 850 M 1140 852 L 1168 866 L 1252 866" color={C.blue} at={c("b4", 0.7)} />
        <Write x={1300} y={810} size={42} color={C.gray} at={c("b4", 0.75)}>a thick book</Write>
      </G>
      <Punch at={c("b5", 0.3)}>how many bytes does a word have?</Punch>
    </>
  ),
  file: ({ c }) => (
    <>
      {[["photo", C.blue, "f1", 0.45], ["song", C.green, "f1", 0.75]].map(([n, color, l, f], i) => (
        <G key={n as string} o={[[c("f2"), 0.42]]}>
          <Stroke d={`M ${330 + i * 330} 230 L ${470 + i * 330} 230 L ${510 + i * 330} 270 L ${510 + i * 330} 440 L ${330 + i * 330} 440 Z M ${470 + i * 330} 230 L ${470 + i * 330} 270 L ${510 + i * 330} 270`} color={color as string} at={c(l as string, f as number)} />
          <Write x={420 + i * 330} y={360} size={38} anchor="middle" color={color as string} at={c(l as string, f as number) + 0.4}>{n as string}</Write>
        </G>
      ))}
      <G at={c("f2")}>
        <Box x={330} y={560} w={1260} h={120} at={c("f2", 0.1)} />
        <Write x={960} y={636} size={44} mono anchor="middle" color={C.gray} at={c("f2", 0.25)} dur={2}>01100001 01100100 01100001 00101100 …</Write>
        <Write x={330} y={535} size={36} color={C.gray} at={c("f2", 0.7)}>its name</Write>
      </G>
      <G at={c("f3")}>
        <Stroke d="M 1040 230 L 1180 230 L 1220 270 L 1220 440 L 1040 440 Z M 1180 230 L 1180 270 L 1220 270" color={C.lemon} at={c("f3", 0.1)} />
        <Write x={1130} y={352} size={38} anchor="middle" color={C.lemon} at={c("f3", 0.2)}>your</Write>
        <Write x={1130} y={396} size={38} anchor="middle" color={C.lemon} at={c("f3", 0.24)}>table</Write>
        <Write x={1260} y={350} size={40} at={c("f3", 0.35)}>also just a file</Write>
      </G>
      <Punch at={c("f4", 0.15)} y={860}>what's its name? how big is it?</Punch>
    </>
  ),
  server: ({ c }) => (
    <>
      <G>
        <Person x={1430} y={360} s={0.95} hair="glasses" mood="smile" at={c("s1", 0.05)} color={C.blue} />
        <Stroke d="M 1160 590 Q 1430 584 1720 591 L 1720 780 L 1160 780 Z" at={c("s2", 0.6)} color={C.blue} />
        <Write x={1440} y={700} size={52} weight={650} anchor="middle" color={C.blue} at={c("s2", 0.3)}>the server</Write>
        <Write x={1440} y={840} size={36} anchor="middle" color={C.gray} at={c("s1", 0.4)}>Postgres, waiting for questions</Write>
      </G>
      <G at={c("s3")}>
        <Person x={420} y={360} s={0.95} hair="long" mood="smile" at={c("s3", 0.1)} color={C.lemon} />
        <Write x={420} y={700} size={52} weight={650} anchor="middle" color={C.lemon} at={c("s3", 0.75)}>the client</Write>
        <Write x={420} y={760} size={36} anchor="middle" color={C.gray} at={c("s3", 0.35)}>you, or your app</Write>
      </G>
      <G at={c("s4")}>
        <Stroke d="M 580 470 C 760 540 1000 540 1240 470" color={C.green} w={5} at={c("s4", 0.25)} dur={1.2} />
        <Write x={910} y={570} size={42} anchor="middle" color={C.green} at={c("s4", 0.35)}>a connection</Write>
      </G>
      <Chip k={[[c("s5", 0.1), 640, 330], [c("s5", 0.45), 1200, 330]]} at={c("s5", 0.05)} color={C.lemon} size={36}>query</Chip>
      <Chip k={[[c("s5", 0.6), 1200, 410], [c("s5", 0.95), 640, 410]]} at={c("s5", 0.55)} color={C.blue} size={36}>answer</Chip>
      <Box x={130} y={180} w={1660} h={720} r={24} at={c("s6", 0.1)} color={C.gray} />
      <Punch at={c("s6", 0.3)}>all of it, inside your browser</Punch>
    </>
  ),
  q1: ({ c }) => <Question c={c} n={1} of={2} ask="q1" think={5} q={["The power goes out before you save.", "What's gone?"]} answers={[{ at: c("r1"), head: "What was only in memory", sub: "memory forgets" }, { at: c("r2"), head: "What you saved is still there", sub: "the disk remembers" }]} />,
  q2: ({ c }) => <Question c={c} n={2} of={2} ask="q2" think={5} q={["Memory is so fast.", "Why not keep everything there?"]} answers={[{ at: c("k1"), head: "It forgets, and it costs more", sub: "so there's never enough of it" }, { at: c("k2"), head: "So a database uses both", sub: "most of its tricks are about that" }]} />,
  remember: ({ c }) => (
    <>
      <G out={c("m5") - 0.2}><Remember c={c} title="Four words to remember" titleAt="m0" items={[{ at: "m1", text: "Memory: fast, but it forgets" }, { at: "m2", text: "Disk: slower, but it remembers" }, { at: "m3", text: "Byte: about one letter" }, { at: "m4", text: "Server: a program that waits for questions" }]} /></G>
      <G at={c("m5")}>
        <Person x={620} y={420} s={1} hair="bun" mood="smile" at={c("m5")} />
        <Label x={900} y={430} w={480} h={150} size={60} color={C.lemon} at={c("m5", 0.3)}>a table</Label>
        <Write x={1140} y={670} size={40} color={C.gray} anchor="middle" at={c("m5", 0.55)}>what is it, really?</Write>
      </G>
    </>
  ),
};
