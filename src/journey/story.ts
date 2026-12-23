import type { Place, Scene, Signal, Slot, SlotContent, SlotState, Stop, Trace } from "./types";

/**
 * Turns the raw signals of a statement into a few stops a beginner can follow.
 * Works from the signals alone, so it tells recorded journeys and live SQL the same way.
 */

type Phase =
  | "ask" | "plan" | "search" | "fetch" | "change" | "note" | "index" | "work"
  | "prune" | "clean" | "reclaim" | "map" | "commit" | "reply" | "checkpoint";

/**
 * What a beginner sees. Postgres takes more steps than this; the smaller ones are folded
 * into a neighbour, so their signals are still there under "Reported by".
 */
type Step = "ask" | "lookup" | "load" | "change" | "work" | "clean" | "save" | "reply" | "catchup";

const FOCUS: Record<Step, Place> = {
  ask: "you",
  lookup: "index",
  load: "memory",
  change: "memory",
  work: "memory",
  clean: "memory",
  save: "notes",
  reply: "you",
  catchup: "file",
};

/** The signal that best sums a step up, most telling first. */
const KEY: Record<Step, string[]> = {
  ask: ["query.received"],
  lookup: ["index.searched"],
  load: ["disk.read", "scan.page", "tuple.fetched", "file.extended", "buffer.hit"],
  change: ["tuple.superseded", "tuple.deleted", "tuple.placed"],
  work: ["wal.inserted"],
  clean: ["page.pruned"],
  save: ["wal.synced", "wal.inserted"],
  reply: ["query.done", "xact.aborted"],
  catchup: ["page.written", "checkpoint.done"],
};

type Chapter = { phase: Phase; signals: Signal[] };

function chapters(trace: Trace): Chapter[] {
  const has = (n: string) => trace.signals.some((s) => s.name === n);
  const vacuum = has("vacuum.started");
  const checkpoint = has("checkpoint.started");
  // CREATE TABLE and friends: real work, but not a row's journey
  const utility = !has("query.planned") && !vacuum && !checkpoint;
  const isIndex = (s: Signal) => trace.rels[String(s.data.rel)]?.kind === "i";

  const out = new Map<Phase, Signal[]>();
  let current = "ask" as Phase;
  let planned = !has("query.planned");
  let changed = false;
  let committing = false;
  // Seen before we know what they were for: the transaction id, and index page reads
  // that may belong to a lookup or to an insert.
  let xid: Signal[] = [];
  let reads: Signal[] = [];

  const add = (phase: Phase, ...signals: Signal[]) => {
    if (!signals.length) return;
    out.set(phase, [...(out.get(phase) ?? []), ...signals]);
    current = phase;
  };
  const settleReads = (phase: Phase) => {
    const r = reads;
    reads = [];
    add(phase, ...r);
  };

  for (const s of trace.signals) {
    const n = s.name;
    if (n === "query.received") add("ask", s);
    else if (n === "query.parsed" || n === "query.analyzed" || n === "query.planned") {
      add("plan", s);
      if (n === "query.planned") planned = true;
    } else if (n === "query.done" || n === "xact.committed" || n === "xact.aborted") {
      settleReads("index");
      add("reply", s);
    } else if (n.startsWith("checkpoint.") || s.proc === "checkpointer") add("checkpoint", s);
    else if (n === "wal.inserted" && s.data.rmgr === "Transaction") {
      settleReads("index");
      committing = true;
      add(s.data.type === "ABORT" ? "reply" : "commit", s);
    } else if (n === "wal.written" || n === "wal.synced") add(committing ? "commit" : current, s);
    else if (utility) add("work", s);
    else if (!planned) add("plan", s);
    else if (vacuum) {
      if (n === "vacuum.started") add("plan", s);
      else if (n === "page.pruned") add("prune", s);
      else if (n === "index.cleaned") add("clean", s);
      else if (n === "slots.reclaimed" || n === "table.truncated") add("reclaim", s);
      else if (n === "page.allvisible") add("map", s);
      else if (current === "plan" && !isIndex(s) && s.data.fork === 0) add("fetch", s);
      else add(current, s);
    } else if (n === "xid.assigned") xid.push(s);
    else if (n === "index.searched") {
      settleReads("search");
      add("search", s);
    } else if (n === "tuple.fetched" || n === "scan.page") add("fetch", s);
    else if (n.startsWith("tuple.")) {
      settleReads("search");
      add("change", ...xid, s);
      xid = [];
      changed = true;
    } else if (n === "index.inserted" || n === "index.split" || (n === "wal.inserted" && s.data.rmgr === "Btree")) {
      settleReads("index");
      add("index", s);
    } else if (n === "wal.inserted") add("note", s);
    else if (isIndex(s)) reads.push(s);
    else if (n === "buffer.dirtied") add("change", s);
    else if (n === "page.pruned") add(current, s);
    else add(changed ? current : "fetch", s);
  }
  settleReads("index");

  // A statement rejected outright never reports back; it still needs an ending.
  if (!trace.ok && !out.has("reply")) out.set("reply", trace.signals.slice(-1));

  // BEGIN and COMMIT each finish early, but the story ends once: saved, then answered.
  const last = (p: Phase) => (p === "reply" ? 2 : p === "commit" ? 1 : 0);
  return [...out].map(([phase, signals]) => ({ phase, signals })).sort((a, b) => last(a.phase) - last(b.phase));
}

type Beat = { step: Step; signals: Signal[] };

/** Folds the engine's phases into the steps a beginner sees. */
function beats(trace: Trace): Beat[] {
  const all = chapters(trace);
  const has = (p: Phase) => all.some((c) => c.phase === p);
  const writes = has("change");
  // Copying the table into memory is only worth a stop when something actually happens there.
  const loads = (signals: Signal[]) =>
    !writes || signals.some((s) => s.name === "disk.read" || s.name === "file.extended");

  // How saving works is the INSERT's lesson. Here the news is what happened to the row.
  const brief = has("commit") && trace.signals.some((s) => s.name === "tuple.superseded" || s.name === "tuple.deleted");

  const step = ({ phase, signals }: Chapter): Step => {
    switch (phase) {
      case "ask":
      case "plan":
        return "ask";
      case "search":
        return writes ? "change" : "lookup";
      case "fetch":
        return has("prune") || has("map") ? "clean" : loads(signals) ? "load" : "change";
      case "change":
        return "change";
      case "note":
      case "index":
      case "commit":
        return has("commit") ? "save" : "change";
      case "prune":
      case "clean":
      case "reclaim":
      case "map":
        return "clean";
      case "work":
        return "work";
      case "reply":
        return brief && trace.ok ? "save" : "reply";
      case "checkpoint":
        return "catchup";
    }
  };

  const out: Beat[] = [];
  for (const c of all) {
    const st = step(c);
    const same = out.find((b) => b.step === st);
    if (same) same.signals.push(...c.signals);
    else out.push({ step: st, signals: [...c.signals] });
  }
  return out;
}

const slots = (content: SlotContent[] | undefined): Slot[] => (content ?? []).map((c) => ({ ...c, fresh: false }));

/** The one part of the table the picture follows: where rows changed, else where they were read. */
function focalPage(trace: Trace): string | null {
  const isTable = (s: Signal) => trace.rels[String(s.data.rel)]?.kind === "r" && s.data.blk !== undefined && !s.data.fork;
  const s =
    trace.signals.find((x) => isTable(x) && (x.name.startsWith("tuple.") || x.name === "page.pruned")) ??
    trace.signals.find(isTable);
  return s ? `${s.data.rel}/${s.data.blk}` : null;
}

function opening(trace: Trace, prev: Scene | null): { scene: Scene; page: string | null } {
  const page = focalPage(trace) ?? Object.keys(trace.before)[0] ?? null;
  const touch = page && trace.signals.find((s) => (s.name === "buffer.hit" || s.name === "buffer.miss") && `${s.data.rel}/${s.data.blk}` === page);
  const before = page ? trace.before[page] : undefined;
  const cold = touch ? touch.name === "buffer.miss" : !before;
  const lookup = beats(trace).some((b) => b.step === "lookup");
  const index = Object.values(trace.rels).find((r) => r.kind === "i");
  return {
    page,
    scene: {
      table: page ? (trace.rels[page.split("/")[0]]?.name ?? null) : null,
      memory: cold ? null : (prev?.memory ?? slots(before)),
      file: prev?.file ?? slots(page ? trace.disk[page] : undefined),
      index: lookup && index ? { name: index.name, answer: null } : null,
      pending: prev?.pending ?? [],
      notes: prev?.notes ?? [],
      safe: prev?.safe ?? false,
    },
  };
}

/** Applies one signal to the picture. */
function advance(scene: Scene, s: Signal, trace: Trace, page: string | null, id: string): Scene {
  const here = `${s.data.rel}/${s.data.blk}` === page && !s.data.fork;
  const next = { ...scene };
  const before = page ? trace.before[page] : undefined;
  const after = page ? trace.after[page] : undefined;

  const set = (off: number, state: SlotState, fresh: boolean) => {
    const p = [...(next.memory ?? slots(before))];
    // Slots this statement didn't touch, on a page that wasn't in the snapshot
    while (p.length < off) p.push({ ...(after?.[p.length] ?? { state: "live", name: null }), fresh: false });
    p[off - 1] = { state, fresh, name: fresh ? (after?.[off - 1]?.name ?? null) : (p[off - 1].name ?? null) };
    next.memory = p;
  };
  const settle = () => {
    if (after && next.memory) next.memory = after.map((c, i) => ({ ...c, fresh: next.memory?.[i]?.fresh ?? false }));
  };

  switch (s.name) {
    case "buffer.hit":
    case "disk.read":
    case "file.extended":
      if (here && !next.memory) next.memory = slots(before);
      break;
    case "tuple.placed":
      if (here) set(Number(s.data.off), "live", true);
      break;
    case "tuple.superseded":
    case "tuple.deleted":
      if (here) set(Number(s.data.off), "dead", false);
      break;
    case "index.searched": {
      // The index answers with a location; the row fetched next shows whose it is.
      const row = trace.signals.slice(trace.signals.indexOf(s)).find((x) => x.name === "tuple.fetched");
      if (next.index && s.data.found && row) next.index = { ...next.index, answer: nameAt(trace, row) };
      break;
    }
    case "vacuum.done":
    case "xact.aborted":
      settle();
      break;
    case "page.written":
      if (here && next.memory) next.file = next.memory;
      break;
    case "wal.inserted": {
      const label = noteFor(s, trace);
      if (label) next.pending = [...next.pending, { id, label }];
      break;
    }
    case "wal.written":
      next.notes = [...next.notes, ...next.pending];
      next.pending = [];
      break;
    case "wal.synced":
      if (next.notes.some((n) => n.label === DONE)) next.safe = true;
      break;
  }
  return next;
}

const DONE = "done";

function nameAt(trace: Trace, s: Signal, off = s.data.off): string | null {
  const key = `${s.data.rel}/${s.data.blk}`;
  const i = Number(off) - 1;
  return trace.before[key]?.[i]?.name ?? trace.after[key]?.[i]?.name ?? null;
}

/** The log record in plain words. Index upkeep and housekeeping records are left out of the picture. */
function noteFor(s: Signal, trace: Trace): string | null {
  if (s.data.type === "COMMIT") return DONE;
  if (s.data.rmgr !== "Heap" && s.data.rmgr !== "Heap2") return null;
  const type = String(s.data.type);
  // The change this record describes is the last one signalled before it.
  const cause = trace.signals.slice(0, trace.signals.indexOf(s)).findLast((x) => x.name.startsWith("tuple."));
  if (!cause) return null;
  if (type.includes("UPDATE")) return `${nameAt(trace, cause) ?? "row"} → ${newName(trace, cause) ?? "new version"}`;
  if (type.includes("INSERT")) return `add ${nameAt(trace, cause) ?? "row"}`;
  if (type === "DELETE") return `delete ${nameAt(trace, cause) ?? "row"}`;
  return null;
}

const newName = (trace: Trace, s: Signal) => trace.after[`${s.data.rel}/${s.data.newblk}`]?.[Number(s.data.newoff) - 1]?.name ?? null;

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

function words(step: Step, signals: Signal[], trace: Trace, scene: Scene, later: boolean): { title: string; body: string } {
  const all = trace.signals;
  const has = (n: string) => all.some((s) => s.name === n);
  const placed = all.filter((s) => s.name === "tuple.placed");
  const old = all.filter((s) => s.name === "tuple.superseded");
  const gone = all.filter((s) => s.name === "tuple.deleted");
  // Signals are capped for huge statements, so trust the server's own total over a count.
  const total = (n: number) => (trace.truncated ? Number(all.findLast((s) => s.name === "query.done")?.data.rows ?? n) : n);
  /** "linus", "linus and ken", or "300 rows" */
  const who = (list: Signal[]) => {
    const names = list.map((s) => nameAt(trace, s));
    return total(list.length) <= 2 && names.every(Boolean) ? names.join(" and ") : plural(total(list.length), "row");
  };
  const many = old.length > 1 || gone.length > 1 || (!old.length && placed.length > 1);

  switch (step) {
    case "ask": {
      const pages = Object.keys(trace.before).length;
      const rows = scene.file.filter((x) => x.state === "live").length;
      const home = pages === 1 && rows ? `Your table is a file on disk. It has ${plural(rows, "row")} in it.` : "Your table is a file on disk.";
      if (has("vacuum.started")) return { title: "Crossed-out rows pile up.", body: "They take up space, and nobody needs them any more. VACUUM is how Postgres cleans them away. It normally runs by itself." };
      if (old.length) return { title: `You ask Postgres to change ${who(old)}.`, body: "You might expect it to go and edit the row. It doesn't." };
      if (gone.length) return { title: `You ask Postgres to delete ${who(gone)}.`, body: "You might expect the row to disappear. It doesn't, at least not yet." };
      if (placed.length) return { title: `You ask Postgres to add ${who(placed)}.`, body: home };
      if (!trace.ok) return { title: "You ask Postgres for something.", body: "It reads your text first, before touching any data." };
      if (has("query.planned")) return { title: "You ask Postgres a question.", body: focalPage(trace) ? "The answer is somewhere in your table. How does it find it?" : "This one doesn't need a table." };
      return { title: "You give Postgres a command.", body: "It reads your text and works out what to do." };
    }

    case "lookup": {
      const found = signals.some((s) => s.name === "index.searched" && s.data.found);
      return {
        title: "It doesn't read every row.",
        body: `It checks an index first. Like the one at the back of a book, it says where to look.${found ? "" : " This time it says: not here."}`,
      };
    }

    case "load": {
      const scans = signals.filter((s) => s.name === "scan.page");
      if (scans.length && !signals.some((s) => s.name === "disk.read"))
        return { title: "It reads every row.", body: `${plural(scans.reduce((sum, s) => sum + Number(s.data.visible), 0), "row")}, checked one by one. That's fine for a small table.` };
      if (signals.some((s) => s.name === "disk.read"))
        return { title: "First, it copies your rows into memory.", body: "Disk is slow, so Postgres works on a copy in memory, which is much faster." };
      if (signals.some((s) => s.name === "file.extended"))
        return { title: "First, it makes some room.", body: "There was no space for this yet, so Postgres adds some to the table." };
      return { title: "It goes straight to that row.", body: "The rows were already in memory from last time, so it didn't even need the disk." };
    }

    case "change": {
      if (old.length)
        return {
          title: many ? "The old rows are still there." : "The old row is still there.",
          body: `Postgres crosses ${many ? "them" : (nameAt(trace, old[0]) ?? "it")} out and adds ${many ? "new ones" : (newName(trace, old[0]) ?? "a new one")} next to ${many ? "them" : "it"}. Someone else might be in the middle of reading the old ${many ? "ones" : "one"}.`,
        };
      if (gone.length)
        return { title: many ? "They're crossed out, not erased." : `${who(gone)} is crossed out, not erased.`, body: "Someone else might still be reading. The space gets cleaned up later." };
      return {
        title: `${who(placed)} ${many ? "are" : "is"} added, but only in memory.`,
        body: `Memory is wiped if the power goes out. At this moment, ${many ? "they" : who(placed)} could still be lost.`,
      };
    }

    case "work":
      return { title: "Postgres does the work.", body: "This command changes how your data is organised, not the rows themselves." };

    case "clean": {
      const removed = signals.reduce((sum, s) => sum + (s.name === "page.pruned" ? Number(s.data.removed) : 0), 0);
      if (!removed) return { title: "Nothing to clean here.", body: "Every row is still in use." };
      return { title: "Now they really go.", body: `Postgres checked that nobody can still be reading them. ${plural(removed, "crossed-out row")} removed, and the space is free for new ones.` };
    }

    case "save":
      if (old.length || gone.length) return { title: "Then it's saved, like any change.", body: "A note on disk first, the table file later." };
      return signals.some((s) => s.name === "wal.synced")
        ? { title: "It writes a note on disk.", body: `${placed.length ? `It says "add ${who(placed)}", then "done".` : "It says what changed."} That's much quicker than updating the table file. Postgres calls these notes the WAL.` }
        : { title: "It makes a note of the change.", body: "The note will reach the disk in a moment. Postgres was told not to wait for it." };

    case "reply": {
      if (!trace.ok) {
        return {
          title: "Postgres says no.",
          body: `${trace.reply.split("\n")[0]}.${placed.length ? ` It had already added ${who(placed)}, so it crosses that out again.` : ""}`,
        };
      }
      if (has("vacuum.started")) return { title: "The table has room again.", body: "The file doesn't get smaller. New rows fill the gaps." };
      if (has("xact.aborted")) return { title: "You changed your mind.", body: "Postgres crosses out what it added. It's as if it never happened." };
      if (placed.length || gone.length)
        return {
          title: "Postgres tells you it's saved.",
          body: later || !scene.safe ? "Your change is in." : "The table file on disk is still the old one. That's fine, because the note is on disk too. If the power fails, Postgres reads the note and makes the change again.",
        };
      const done = all.findLast((s) => s.name === "query.done");
      if (done?.data.tag === "SELECT") return { title: "You get your answer.", body: `${plural(Number(done.data.rows), "row")}. Looking doesn't change anything, so there was nothing to save.` };
      return { title: "Postgres tells you it's done.", body: "Your rows are as they were." };
    }

    case "catchup":
      return {
        title: later ? "Later, the file catches up." : "The file catches up.",
        body: "Every few minutes, Postgres copies the changes from memory into the table file, many at a time. Now both match.",
      };
  }
}

/** Traces played one after another, as a single journey. */
export function tell(traces: Trace[]): Stop[] {
  const stops: Stop[] = [];
  let prev: Scene | null = null;

  traces.forEach((trace, ti) => {
    const open = opening(trace, prev);
    let scene = open.scene;
    let n = 0;
    for (const { step, signals } of beats(trace)) {
      for (const s of signals) scene = advance(scene, s, trace, open.page, `${ti}-${n++}`);
      // A follow-up statement is only there for its effect, not to be asked for again.
      if (ti > 0 && step !== "catchup") continue;
      stops.push({
        id: `${ti}-${step}`,
        focus: FOCUS[step],
        ...words(step, signals, trace, scene, ti > 0),
        signals,
        key: KEY[step].map((k) => signals.find((s) => s.name === k)).find(Boolean) ?? signals[0],
        scene,
      });
    }
    prev = scene;
  });
  return stops;
}
