import { Box, C, G, Person, Ring, Stroke, Title, Write, measure } from "./ink";
import type { Cue } from "./types";

/** Shared scene layouts: the interview question, the closing list, a WAL note. */

export function Question({ c, n, of, q, ask, think, answers }: { c: Cue; n: number; of: number; q: string[]; ask: string; think: number; answers: { at: number; head: string; sub: string }[] }) {
  const t0 = c(ask);
  return (
    <>
      <Person x={230} y={300} s={0.62} hair="glasses" at={c.start + 0.1} label={`${n} of ${of}`} />
      {q.map((line, i) => <Write key={line} x={400} y={270 + i * 70} size={56} weight={650} at={t0 + i * 0.9}>{line}</Write>)}
      <Ring x={960} y={660} at={c.end(ask) + 0.2} dur={think - 0.4} />
      {answers.map((a, i) => (
        <G key={a.head} o={i < answers.length - 1 ? [[answers[i + 1].at, 0.42]] : []}>
          <Stroke d={`M 398 ${505 + i * 160} L 400 ${612 + i * 160}`} color={C.lemon} w={5} at={a.at} dur={0.35} />
          <Write x={440} y={550 + i * 160} size={50} weight={650} at={a.at + 0.1}>{a.head}</Write>
          <Write x={440} y={604 + i * 160} size={36} color={C.gray} at={a.at + 0.5}>{a.sub}</Write>
        </G>
      ))}
    </>
  );
}

/** The three words under a film's title, with a dash between them. */
export function Words({ words, at }: { words: string[]; at: (i: number) => number }) {
  const gap = 170;
  const widths = words.map((w) => measure(w, 56));
  let x = 960 - (widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1)) / 2;
  return (
    <>
      {words.map((w, i) => {
        const left = x;
        const end = left + widths[i];
        x = end + gap;
        return (
          <G key={w}>
            <Write x={left} y={690} size={56} color={C.lemon} at={at(i)}>{w}</Write>
            {i < words.length - 1 ? <Stroke d={`M ${end + 58} 672 L ${end + 112} 671`} color={C.gray} at={at(i) + 0.5} dur={0.3} /> : null}
          </G>
        );
      })}
    </>
  );
}

export function Remember({ c, title, titleAt, items }: { c: Cue; title: string; titleAt: string; items: { at: string; text: string }[] }) {
  return (
    <>
      <Title at={c(titleAt)} y={196}>{title}</Title>
      {items.map((it, i) => (
        <G key={it.at} o={i < items.length - 1 ? [[c(items[i + 1].at), 0.42]] : []}>
          <Write x={330} y={350 + i * 132} size={56} weight={700} color={C.lemon} at={c(it.at)}>{String(i + 1)}</Write>
          <Write x={420} y={350 + i * 132} size={50} at={c(it.at) + 0.2}>{it.text}</Write>
        </G>
      ))}
    </>
  );
}

export function NumberedList({ items, x = 480, y = 350, gap = 190 }: { items: { at: number; head: string; sub?: string }[]; x?: number; y?: number; gap?: number }) {
  return (
    <>
      {items.map((it, i) => (
        <G key={it.head} o={i < items.length - 1 ? [[items[i + 1].at, 0.42]] : []}>
          <Stroke d={`M ${x} ${y + i * gap - 40} A 37 37 0 1 1 ${x - 1} ${y + i * gap - 40}`} color={C.lemon} at={it.at} />
          <Write x={x} y={y + i * gap + 13} size={40} weight={700} color={C.lemon} anchor="middle" at={it.at + 0.2}>{String(i + 1)}</Write>
          <Write x={x + 80} y={y + i * gap + 6} size={52} weight={650} at={it.at + 0.2}>{it.head}</Write>
          {it.sub ? <Write x={x + 80} y={y + i * gap + 60} size={36} color={C.gray} at={it.at + 0.6}>{it.sub}</Write> : null}
        </G>
      ))}
    </>
  );
}

/** One line in the notebook (a WAL record). */
export function Note({ x, y, w, h = 66, at = -9, text, right, color = C.bone }: { x: number; y: number; w: number; h?: number; at?: number; text: string; right?: string; color?: string }) {
  return (
    <G>
      <Box x={x} y={y} w={w} h={h} r={8} at={at} dur={0.5} color={color} seed={y} />
      <Write x={x + 22} y={y + h * 0.66} size={h * 0.5} at={at + 0.2} color={color}>{text}</Write>
      {right ? <Write x={x + w - 22} y={y + h * 0.66} size={h * 0.44} anchor="end" at={at + 0.5} color={C.gray}>{right}</Write> : null}
    </G>
  );
}

/** A power plug and its socket; `pulledAt` yanks it out. */
export function Plug({ x, y, at, out }: { x: number; y: number; at: number; out?: number }) {
  return (
    <G out={out}>
      <Box x={x + 90} y={y - 60} w={110} h={120} at={at} />
      <Stroke d={`M ${x + 128} ${y - 22} L ${x + 128} ${y - 2}`} at={at + 0.3} w={6} />
      <Stroke d={`M ${x + 128} ${y + 12} L ${x + 128} ${y + 32}`} at={at + 0.3} w={6} />
      <Stroke d={`M ${x + 30} ${y - 14} L ${x + 2} ${y - 14} M ${x + 30} ${y + 14} L ${x + 2} ${y + 14}`} at={at + 0.2} color={C.red} w={6} />
      <Box x={x - 82} y={y - 36} w={84} h={72} at={at} color={C.red} />
      <Stroke d={`M ${x - 84} ${y} C ${x - 160} ${y} ${x - 150} ${y + 90} ${x - 240} ${y + 84}`} at={at + 0.2} color={C.red} />
    </G>
  );
}

/** The scene before the last hands-on stop: a few commands, written by hand. */
export function Playground({ c, commands }: { c: Cue; commands: string[] }) {
  return (
    <>
      <Title at={c.start + 0.2} y={210}>Your turn</Title>
      <Box x={330} y={300} w={1260} h={130 + commands.length * 96} r={20} at={c.start + 0.5} color={C.gray} />
      {[0, 1, 2].map((i) => <Stroke key={i} d={`M ${372 + i * 36} 340 A 8 8 0 1 1 ${371 + i * 36} 340`} color={C.gray} at={c.start + 0.8 + i * 0.1} dur={0.2} />)}
      {commands.map((cmd, i) => (
        <G key={cmd}>
          <Write x={390} y={438 + i * 96} size={40} mono color={C.lemon} at={c("z1", 0.15) + i * 0.95}>{">"}</Write>
          <Write x={440} y={438 + i * 96} size={40} mono at={c("z1", 0.15) + 0.1 + i * 0.95} dur={0.8}>{cmd}</Write>
        </G>
      ))}
      <Write x={960} y={950} size={50} weight={650} color={C.lemon} anchor="middle" at={c("z2", 0.4)}>take your time</Write>
    </>
  );
}

/** A new word and what it means, next to the drawing it belongs to. */
export function Meaning({ x = 960, y, at, word, children }: { x?: number; y: number; at: number; word: string; children: string }) {
  const gap = 22;
  const a = measure(word, 44, 650);
  const b = measure(children, 40);
  const left = x - (a + gap + b) / 2;
  return (
    <>
      <Write x={left} y={y} size={44} weight={650} color={C.lemon} at={at}>{word}</Write>
      <Write x={left + a + gap} y={y} size={40} color={C.bone} at={at + 0.4}>{children}</Write>
    </>
  );
}
