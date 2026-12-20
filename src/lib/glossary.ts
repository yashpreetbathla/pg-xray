export type GlossaryEntry = { term: string; def: string; aliases: string[] };

export const GLOSSARY: Record<string, GlossaryEntry> = {
  xmin: { term: "xmin", def: "The id of the transaction that created this tuple version. Snapshots use it to decide whether the row exists yet.", aliases: ["xmin"] },
  xmax: { term: "xmax", def: "The id of the transaction that deleted, updated or locked this version. 0 (—) means nobody has.", aliases: ["xmax"] },
  ctid: { term: "ctid", def: "A tuple's physical address: (page, line pointer) — what SELECT ctid returns. Every UPDATE, HOT or not, gives the row a new ctid.", aliases: ["ctid", "tid", "tids"] },
  tctid: { term: "t_ctid", def: "A field in the tuple header. It holds the tuple's own ctid until an UPDATE replaces it; then it points to the newer version.", aliases: ["t_ctid"] },
  lp: { term: "line pointer", def: "A 4-byte slot after the page header holding a tuple's offset and length. Indexes point at line pointers, so tuples can move within the page.", aliases: ["line pointers", "line pointer"] },
  tuple: { term: "tuple", def: "One physical version of a row: a 23-byte header (xmin, xmax, t_ctid, flags) followed by the column data.", aliases: ["tuples", "tuple"] },
  hot: { term: "HOT update", def: "Heap-Only Tuple update: when no indexed column changes and the page has room, the new version stays on the same page and no index entries are written.", aliases: ["HOT updates", "HOT update", "HOT"] },
  heapOnly: { term: "heap-only tuple", def: "A version created by a HOT update. No index points at it directly; it's reached by following the t_ctid chain from the root tuple.", aliases: ["heap-only tuple", "heap-only", "HEAP_ONLY"] },
  redirect: { term: "redirect", def: "A line pointer with no tuple that forwards to another line pointer — left behind when pruning removes the root of a HOT chain.", aliases: ["redirected", "redirect"] },
  dead: { term: "dead tuple", def: "A version no running or future transaction can see. It still takes space until VACUUM (or pruning) removes it.", aliases: ["dead tuples", "dead tuple"] },
  hint: { term: "hint bits", def: "Flags on a tuple caching whether xmin/xmax committed, so later readers skip the pg_xact lookup. Setting them dirties the page.", aliases: ["hint bits", "hint bit"] },
  fpi: { term: "full-page image (FPI)", def: "A copy of the whole 8 KB page in WAL, written on the first change after a checkpoint so a torn write can be repaired on recovery.", aliases: ["full-page images", "full-page image", "FPI"] },
  wal: { term: "WAL", def: "Write-Ahead Log: every change is recorded here before the data page is written, which makes commits durable and enables replication.", aliases: ["WAL"] },
  lsn: { term: "LSN", def: "Log Sequence Number: a byte position in the WAL, like 0/1A2B3C. Each page remembers the LSN of the last record that changed it.", aliases: ["LSNs", "LSN"] },
  vm: { term: "visibility map", def: "Two bits per heap page kept in a separate fork: all-visible and all-frozen. VACUUM and index-only scans use it to skip pages.", aliases: ["visibility map"] },
  allVisible: { term: "all-visible", def: "Every tuple on the page is visible to every transaction — index-only scans can trust the index without visiting the heap.", aliases: ["all-visible"] },
  freeze: { term: "freeze", def: "Marking a tuple's xmin as 'infinitely old' so it stays visible after the 32-bit transaction counter wraps around.", aliases: ["all-frozen", "frozen", "freezes", "freeze", "FREEZE"] },
  vacuum: { term: "VACUUM", def: "Removes dead tuples and their index entries, makes the space reusable, and updates the visibility map. It doesn't shrink the file.", aliases: ["VACUUM"] },
  fillfactor: { term: "fillfactor", def: "How full INSERT may pack a page (here 70%). The rest is reserved so UPDATEs can stay HOT on the same page.", aliases: ["fillfactor"] },
  leaf: { term: "btree leaf", def: "The bottom level of a btree index: sorted (key → heap tid) entries. Upper levels just route searches down to leaves.", aliases: ["btree leaf", "leaf page", "leaf"] },
  posting: { term: "posting list", def: "Btree deduplication: one key stored once with a list of heap tids, instead of one entry per duplicate.", aliases: ["posting list"] },
  header: { term: "page header", def: "The first 24 bytes of every page: page LSN, checksum, flags, pd_lower, pd_upper, pd_special, version and prune xid.", aliases: ["page header"] },
  lowerUpper: { term: "lower / upper", def: "pd_lower is where the line pointer array ends; pd_upper is where tuple data begins. Free space is everything in between.", aliases: ["pd_lower", "pd_upper", "lower/upper"] },
};

type Match = { key: string };
const index: [string, Match][] = [];
for (const [key, e] of Object.entries(GLOSSARY)) for (const a of e.aliases) index.push([a, { key }]);
index.sort((a, b) => b[0].length - a[0].length);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const caseSensitive = new Set(["HOT", "FPI", "WAL", "LSN", "LSNs", "VACUUM", "FREEZE", "HEAP_ONLY"]);
export const TERM_RE = new RegExp(
  `(?<![\\w-])(${index.map(([a]) => escape(a)).join("|")})(?![\\w-])`,
  "gi",
);

export function lookupTerm(text: string): string | null {
  for (const [a, m] of index) {
    if (caseSensitive.has(a) ? a === text : a.toLowerCase() === text.toLowerCase()) return m.key;
  }
  return null;
}

export type Segment = string | { key: string; text: string };

/** Splits text into plain strings and glossary terms (first occurrence of each term only). */
export function segmentText(text: string): Segment[] {
  const out: Segment[] = [];
  const seen = new Set<string>();
  let last = 0;
  for (const m of text.matchAll(TERM_RE)) {
    const key = lookupTerm(m[0]);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push({ key, text: m[0] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
