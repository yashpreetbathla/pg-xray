export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const kb = n / 1024;
  return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} kB`;
}

/** "(0,3)" -> "0,3"; returns null for anything unparsable */
export function tidKeyFromCtid(ctid: string | null | undefined): string | null {
  if (!ctid) return null;
  const m = /\(?\s*(\d+)\s*,\s*(\d+)\s*\)?/.exec(ctid);
  return m ? `${m[1]},${m[2]}` : null;
}

export function parseTid(ctid: string | null | undefined): { blk: number; off: number } | null {
  const k = tidKeyFromCtid(ctid);
  if (!k) return null;
  const [blk, off] = k.split(",").map(Number);
  return { blk, off };
}

export const tidKey = (blk: number, off: number) => `${blk},${off}`;

export const isZeroXid = (x: string | null | undefined) => !x || x === "0";
