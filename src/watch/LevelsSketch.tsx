import { Arrow, Box, C, G, Write } from "./ink";
import type { Levels } from "./probe";

const n = (x: number) => x.toLocaleString("en-US");

/** An index, floor by floor: how many pages there are on each level right now. */
export function LevelsSketch({ levels, x, y, w, at }: { levels: Levels; x: number; y: number; w: number; at: number }) {
  const deep = levels.pages.length;
  const gap = 230;
  const left = w - 290;
  return (
    <>
      <Write x={x} y={y + 6} size={44} weight={650} at={at}>{`${n(levels.rows)} rows, ${deep} ${deep === 1 ? "level" : "levels"}`}</Write>
      {levels.pages.map((pages, i) => {
        const leaf = i === deep - 1;
        const root = i === 0;
        const color = root ? C.lemon : leaf ? C.bone : C.blue;
        const k = Math.min(pages, 12);
        const bw = Math.min(110, left / k - 10);
        const top = y + 80 + i * gap;
        const t = at + 0.4 + i * 0.7;
        const mid = (j: number) => x + ((j + 0.5) * left) / k;
        return (
          <G key={i}>
            {Array.from({ length: k }, (_, j) => <Box key={j} x={mid(j) - bw / 2} y={top} w={bw} h={92} r={8} at={t + j * 0.05} color={color} seed={i * 20 + j + 1} />)}
            {pages > k ? <Write x={x + left / 2} y={top + 126} size={28} anchor="middle" color={C.gray} at={t + 0.7}>{`and ${n(pages - k)} more`}</Write> : null}
            <Write x={x + w} y={top + 42} size={36} weight={650} anchor="end" color={color} at={t + 0.3}>{root && leaf ? "root and leaf" : root ? "the root" : leaf ? "leaves" : "signposts"}</Write>
            <Write x={x + w} y={top + 84} size={30} anchor="end" color={C.gray} at={t + 0.5}>{`${n(pages)} ${pages === 1 ? "page" : "pages"}`}</Write>
            {leaf ? null : [0, 1, 2].map((j) => <Arrow key={j} from={[x + left / 2 + (j - 1) * 60, top + 98]} to={[x + left / 2 + (j - 1) * left * 0.36, top + gap - 8]} color={C.gray} head={11} at={t + 0.5 + j * 0.08} />)}
          </G>
        );
      })}
    </>
  );
}
