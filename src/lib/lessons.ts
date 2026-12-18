/** Spotlight regions components can light up. */
export type RegionId =
  | "tuple:new" // cards/blocks that appeared this run
  | "tuple:xmax" // cards whose xmax changed this run
  | "tuple:heapOnly" // new heap-only (HOT) tuple card
  | "tuple:dead" // tuples that are present but no longer visible
  | "pagemap" // the PageMap as a whole
  | "pagemap:free" // the free-space hatch
  | "pagemap:lp" // line pointer slices
  | "index" // the whole index section
  | "index:new" // new index entries
  | "index:none" // "no new index entries" caption (HOT)
  | "wal" // WAL panel
  | "wal:fpi" // rows carrying a full-page image
  | "wal:fpi-hint" // XLOG/FPI_FOR_HINT row
  | "wal:commit" // Transaction/COMMIT or ABORT
  | "stats:dead"
  | "stats:hot"
  | "stats:pages"
  | "vm"; // visibility map chips

export type Lesson = {
  id: string;
  title: string;
  /** must match an id in shared/presets.ts */
  presetId: string;
  why: string;
  lookFor: string[];
  takeaway: string;
  spotlight: RegionId[];
  /** open the index section by default for this lesson */
  aboutIndexes: boolean;
};

export const LESSONS: Lesson[] = [
  {
    id: "insert",
    title: "Insert a row",
    presetId: "insert",
    why: "Every row lives as a tuple inside an 8 KB heap page. An INSERT appends a tuple at the end of free space and a 4-byte line pointer at the start.",
    lookFor: [
      "A new tuple block drops into the page map; free space shrinks from both ends",
      "The new card's xmin is your transaction id, xmax is empty",
      "WAL: one Heap/INSERT, one Btree/INSERT_LEAF per index, then a COMMIT",
    ],
    takeaway: "A row is a tuple + a line pointer; xmin records who created it and every index gets a pointer to its ctid.",
    spotlight: ["tuple:new", "pagemap:free", "wal"],
    aboutIndexes: false,
  },
  {
    id: "hot-update",
    title: "HOT update",
    presetId: "hot-update",
    why: "Postgres never updates in place: an UPDATE writes a whole new tuple version. If no indexed column changed and the page has room, it's a HOT update.",
    lookFor: [
      "The old tuple gets an xmax and a HOT ↗ flag; its ctid now points to the new version",
      "The new card is heap-only (lemon top edge in the page map)",
      "The index strip doesn't change at all",
    ],
    takeaway: "HOT keeps the new version on the same page and skips every index — that's why fillfactor < 100 pays off.",
    spotlight: ["tuple:heapOnly", "tuple:xmax", "index:none", "stats:hot"],
    aboutIndexes: true,
  },
  {
    id: "indexed-update",
    title: "Update an indexed column",
    presetId: "indexed-update",
    why: "Changing the email changes a key in users_email_idx, so the update can't be HOT: the indexes need entries for the new version.",
    lookFor: [
      "A new tuple appears that is NOT heap-only",
      "Both indexes gain an entry pointing to the new ctid",
      "WAL shows Heap/UPDATE plus Btree/INSERT_LEAF records",
    ],
    takeaway: "A non-HOT update costs a new heap tuple plus one new entry in every index — even indexes whose column didn't change.",
    spotlight: ["tuple:new", "index:new"],
    aboutIndexes: true,
  },
  {
    id: "delete",
    title: "Delete a row",
    presetId: "delete",
    why: "DELETE doesn't erase anything. Other transactions may still need to see the row, so Postgres only marks it.",
    lookFor: [
      "The tuple's xmax is set to the deleting transaction",
      "The page map still holds the same bytes — nothing is freed",
      "Dead tuples goes up by one in the stats",
    ],
    takeaway: "A delete is just an xmax stamp; the space comes back only when VACUUM removes the dead tuple.",
    spotlight: ["tuple:xmax", "stats:dead"],
    aboutIndexes: false,
  },
  {
    id: "rollback",
    title: "Update, then roll back",
    presetId: "rollback",
    why: "A rolled-back transaction still wrote its new tuple version to the page. Rolling back just marks the xid as aborted.",
    lookFor: [
      "A new tuple appears but is dead on arrival (struck)",
      "WAL ends with Transaction/ABORT instead of COMMIT",
      "The original row is still the visible one",
    ],
    takeaway: "ROLLBACK is cheap because nothing is undone — the aborted version is simply invisible garbage for VACUUM.",
    spotlight: ["tuple:new", "tuple:dead", "wal:commit"],
    aboutIndexes: false,
  },
  {
    id: "checkpoint",
    title: "Checkpoint",
    presetId: "checkpoint",
    why: "A checkpoint flushes every dirty page to disk. After it, the first change to any page must log the whole page into WAL so a torn write can be repaired.",
    lookFor: [
      "WAL: a single XLOG/CHECKPOINT_ONLINE record",
      "No heap tuples change",
      "Remember this — the next lesson's SELECT will pay for it",
    ],
    takeaway: "Checkpoints reset the 'first touch' rule: the next modification of each page will include a full-page image.",
    spotlight: ["wal"],
    aboutIndexes: false,
  },
  {
    id: "select",
    title: "A SELECT that writes WAL",
    presetId: "select",
    why: "The first reader after a commit checks pg_xact and caches the answer in hint bits on the tuple. Right after a checkpoint, that tiny change forces a full-page image.",
    lookFor: [
      "Cards gain 'hint: xmin committed' / 'xmax committed' chips",
      "WAL shows XLOG/FPI_FOR_HINT with an FPI badge of ~8 kB",
      "The rows you asked for appear in the result table",
    ],
    takeaway: "Reads can write: setting hint bits after a checkpoint logs a full-page image (with checksums or wal_log_hints on).",
    spotlight: ["wal:fpi-hint", "wal:fpi"],
    aboutIndexes: false,
  },
  {
    id: "vacuum",
    title: "VACUUM",
    presetId: "vacuum",
    why: "VACUUM finds tuples no transaction can see anymore, removes their index entries, frees their space and updates the visibility map.",
    lookFor: [
      "Dead tuples vanish and the free space grows back",
      "Line pointers become UNUSED (or REDIRECT for HOT chains)",
      "The page's all-visible bit turns on",
    ],
    takeaway: "VACUUM is what actually reclaims space — and by marking pages all-visible it lets index-only scans skip the heap.",
    spotlight: ["pagemap:free", "vm", "stats:dead"],
    aboutIndexes: true,
  },
  {
    id: "freeze",
    title: "VACUUM (FREEZE)",
    presetId: "freeze",
    why: "Transaction ids are 32-bit and wrap around. Freezing marks old tuples as 'visible to everyone forever' so their xmin no longer matters.",
    lookFor: [
      "WAL shows a freeze record for the page",
      "The page's all-frozen bit turns on",
      "Tuple data is untouched — only header bits change",
    ],
    takeaway: "Freezing is how Postgres survives xid wraparound; all-frozen pages can be skipped by future anti-wraparound vacuums.",
    spotlight: ["vm", "wal"],
    aboutIndexes: false,
  },
  {
    id: "bulk",
    title: "Insert 100 rows",
    presetId: "bulk",
    why: "With fillfactor 70, inserts stop using a page once it's 70% full, leaving room for future HOT updates. The rest spill onto a new page.",
    lookFor: [
      "A second heap page appears",
      "Page 0 keeps ~30% free space in reserve",
      "Each index gains 100 entries",
    ],
    takeaway: "fillfactor reserves space per page for HOT updates; inserts move to a new page when they hit it.",
    spotlight: ["stats:pages", "index:new", "pagemap:free"],
    aboutIndexes: true,
  },
  {
    id: "update-all",
    title: "Update every row",
    presetId: "update-all",
    why: "HOT only works while the new version fits on the same page. Update everything and the reserved space runs out.",
    lookFor: [
      "Early rows are HOT (heap-only, no index writes)",
      "Once a page fills, updates become regular and add index entries",
      "HOT updates in the stats grows by less than the number of rows",
    ],
    takeaway: "HOT stops when the page is full — then updates go to another page and every index pays again.",
    spotlight: ["stats:hot", "index:new", "pagemap:free"],
    aboutIndexes: true,
  },
];

export const lessonForPreset = (presetId: string | null | undefined) =>
  presetId ? LESSONS.find((l) => l.presetId === presetId) ?? null : null;
