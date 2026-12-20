// Contract between the X-Ray API (server/) and the UI (src/).

export type LpFlag = "unused" | "normal" | "redirect" | "dead";

/** One line pointer + tuple on a heap page (pageinspect heap_page_items). */
export type HeapItem = {
  lp: number;
  lpFlag: LpFlag;
  lpOff: number; // byte offset of the tuple inside the 8 KB page
  lpLen: number; // tuple length in bytes (0 for unused/dead/redirect)
  redirectTo: number | null; // for redirect line pointers (HOT chains), the lp it points to
  ctid: string | null; // header t_ctid, e.g. "(0,3)": equals own address until updated, then points to the next version
  xmin: string | null;
  xmax: string | null;
  /** decoded t_infomask / t_infomask2 bits that matter for learning */
  flags: {
    xminCommitted: boolean;
    xminInvalid: boolean; // aborted inserter
    xminFrozen: boolean;
    xmaxCommitted: boolean;
    xmaxInvalid: boolean; // no (valid) deleter yet
    xmaxLockOnly: boolean;
    updated: boolean; // HEAP_UPDATED: this tuple is a newer version
    hotUpdated: boolean; // HEAP_HOT_UPDATED: an update created a HOT successor
    heapOnly: boolean; // HEAP_ONLY_TUPLE: reachable only via the HOT chain, no index entry
    hasNulls: boolean;
  };
  rawInfomask: number;
  rawInfomask2: number;
  /** visible to a fresh snapshot right now */
  visible: boolean;
  /** column name -> decoded value (string), null for SQL NULL; undefined if no tuple data */
  values: Record<string, string | null> | null;
};

export type HeapPage = {
  blkno: number;
  lsn: string; // page LSN: last WAL record that touched this page
  lower: number; // end of line-pointer array
  upper: number; // start of tuple area
  special: number;
  pageSize: number;
  freeBytes: number; // upper - lower
  pruneXid: string;
  allVisible: boolean; // visibility map bit
  allFrozen: boolean;
  items: HeapItem[];
};

export type IndexItem = {
  offset: number;
  key: string; // decoded key, e.g. "3" or "ada@lovelace.dev"
  heapTids: string[]; // heap TIDs this entry points to (more than one = deduplicated posting list)
  dead: boolean; // LP_DEAD hint: known-dead, can be removed
  isPivot: boolean; // high key / pivot tuple on internal/right-sibling pages
};

export type IndexPage = {
  blkno: number;
  kind: "meta" | "root" | "internal" | "leaf" | "deleted" | "other";
  level: number;
  items: IndexItem[];
};

export type IndexInfo = {
  name: string;
  column: string;
  isPrimary: boolean;
  pages: IndexPage[]; // non-meta pages only
};

export type TableStats = {
  liveTuples: number;
  deadTuples: number;
  inserts: number;
  updates: number;
  hotUpdates: number;
  deletes: number;
  vacuumCount: number;
  lastVacuum: string | null;
  relPages: number; // heap pages on disk
  relBytes: number;
};

export type Snapshot = {
  table: string;
  serverVersion?: string;
  columns: { name: string; type: string }[];
  pages: HeapPage[];
  indexes: IndexInfo[];
  stats: TableStats;
  walInsertLsn: string;
  takenAt: string;
};

/** pg_walinspect pg_get_wal_records_info row */
export type WalRecord = {
  startLsn: string;
  endLsn: string;
  xid: string;
  rmgr: string; // resource manager: Heap, Heap2, Btree, Transaction, XLOG, Standby...
  type: string; // INSERT, HOT_UPDATE, UPDATE, DELETE, PRUNE_ON_ACCESS, VACUUM, INSERT_LEAF, COMMIT, FPI_FOR_HINT...
  recordLength: number;
  mainDataLength: number;
  fpiLength: number; // > 0 means a full-page image was logged
  description: string;
  blockRef: string;
  /** true for records not caused by the statement (checkpoints, running-xacts snapshots, ...) */
  background: boolean;
};

export type RunResult = {
  ok: boolean;
  sql: string;
  error?: string;
  command?: string; // last command tag, e.g. "UPDATE"
  rowCount?: number | null;
  fields?: string[];
  rows?: Record<string, unknown>[]; // first 50 rows of the last statement
  durationMs: number;
  wal: {
    startLsn: string;
    endLsn: string;
    bytes: number;
    records: WalRecord[];
  };
  before: Snapshot;
  after: Snapshot;
};

export type Preset = {
  id: string;
  label: string;
  sql: string;
  /** one-line teaser shown under the button */
  teaches: string;
};
