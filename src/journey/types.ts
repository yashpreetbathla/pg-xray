/** One line from the patched Postgres: a step it took, where in its source, and when. */
export type Signal = {
  /** microseconds since the statement arrived */
  t: number;
  proc: string;
  name: string;
  func: string;
  at: string;
  data: Record<string, number | string>;
};

export type SlotState = "live" | "dead" | "stub" | "redirect" | "unused";

export type SlotContent = { state: SlotState; name: string | null };

/** "relfilenode/block" → what each row slot on that page holds */
export type Pages = Record<string, SlotContent[]>;

/** One statement run on the patched Postgres. */
export type Trace = {
  sql: string;
  ok: boolean;
  /** what psql printed */
  reply: string;
  rels: Record<string, { name: string; kind: string; table: string | null }>;
  before: Pages;
  after: Pages;
  /** the pages as the table file had them before the statement */
  disk: Pages;
  signals: Signal[];
  truncated: boolean;
};

/** What a real crash did to a statement (see crashDuring in lab/lab.mjs). */
export type Crash = { rows: string[]; log: string[] };

export type Journey = { id: string; traces: Trace[]; crashes?: { before: Crash; after: Crash } };

export type Place = "you" | "memory" | "index" | "file" | "notes";

export type Slot = SlotContent & { fresh: boolean };
export type Note = { id: string; label: string };

/** Everything the picture shows at one moment. */
export type Scene = {
  table: string | null;
  /** null: this part of the table isn't in memory yet */
  memory: Slot[] | null;
  file: Slot[];
  /** only when the statement looks something up */
  index: { name: string; answer: string | null } | null;
  /** written in memory, not yet on disk */
  pending: Note[];
  notes: Note[];
  /** the change is on disk as a finished note, so a crash can't lose it */
  safe: boolean;
};

export type Stop = {
  id: string;
  /** where the viewer should be looking */
  focus: Place;
  title: string;
  body: string;
  signals: Signal[];
  /** the one signal that sums this stop up */
  key: Signal;
  scene: Scene;
};
