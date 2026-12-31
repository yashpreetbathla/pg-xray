import type { Episode } from "./types";

/**
 * Every word a beginner may not know, in plain English. The films, the hands-on stops and the word list
 * all read from here: a word that is used in a lesson and has an entry gets explained where it's used.
 */
export type Word = {
  word: string;
  /** short enough to read while the film goes on */
  means: string;
  more?: string;
  /** how it shows up in a sentence; the word itself is always one of them */
  forms?: string[];
  /** the scene that explains it: lesson/scene */
  film?: string;
  group: string;
};

const G = { data: "Where data lives", ask: "Asking", sql: "Words in SQL", tree: "Finding", change: "Changing", wal: "Not losing anything", team: "Who does the work", many: "Many people at once", plan: "Making a plan", far: "Really ahead" };

export const WORDS: Word[] = [
  // where data lives
  { group: G.data, word: "database", forms: ["databases"], film: "table/title", means: "a program that keeps your data, and never loses it", more: "The word is also used for one collection of tables inside of it. One Postgres can hold many databases." },
  { group: G.data, word: "memory", film: "start/memory", means: "the fast place in a computer. It forgets everything without power", more: "Like a desk: what lies on it, you can grab at once. But it's small." },
  { group: G.data, word: "disk", forms: ["disks"], film: "start/memory", means: "the slower place in a computer. It remembers, also without power", more: "Like a big shelf: there's room for a lot, but you have to get up and walk." },
  { group: G.data, word: "byte", forms: ["bytes"], film: "start/bytes", means: "about one letter", more: "ada is 3 bytes. Letters like é, and emojis, need more than one." },
  { group: G.data, word: "kilobyte", forms: ["kilobytes", "kB"], film: "start/bytes", means: "about a thousand bytes: a short email", more: "Exactly 1,024 bytes." },
  { group: G.data, word: "megabyte", forms: ["megabytes", "MB"], film: "start/bytes", means: "about a thousand kilobytes: a thick book" },
  { group: G.data, word: "gigabyte", forms: ["gigabytes", "GB"], means: "about a thousand megabytes: a whole wall of books" },
  { group: G.data, word: "file", forms: ["files"], film: "start/file", means: "a long line of bytes on the disk, with a name" },
  { group: G.data, word: "table", forms: ["tables"], film: "table/ask", means: "rows and columns, like a spreadsheet", more: "On the disk, it's just a file, cut into pages." },
  { group: G.data, word: "row", forms: ["rows"], film: "key/column", means: "one line of a table: one person, one order, one thing" },
  { group: G.data, word: "column", forms: ["columns"], film: "key/column", means: "one kind of information, for all rows: all the names, or all the emails" },
  { group: G.data, word: "value", forms: ["values"], film: "key/column", means: "what's written where a row and a column meet" },
  { group: G.data, word: "page", forms: ["pages"], film: "table/inside", means: "a piece of the file, always 8 kilobytes. Postgres never reads less", more: "Like a box of eggs: you need one, but you have to take the box." },
  { group: G.data, word: "slot", forms: ["slots"], film: "table/page", means: "a small numbered box at the top of a page. It says where a row begins", more: "In the Postgres manual it's called a line pointer, or an item identifier." },
  { group: G.data, word: "address", forms: ["addresses"], film: "table/address", means: "where a row lives: which page, and which slot", more: "(0,5) means page 0, slot 5. When a row is changed, its new copy gets a new address." },
  { group: G.data, word: "ctid", film: "table/address", means: "a hidden column in every table, with the address of the row" },
  // asking
  { group: G.ask, word: "SQL", film: "table/ask", means: "the language that you use to talk to a database", more: "Short sentences, almost like English: SELECT name FROM users." },
  { group: G.ask, word: "query", forms: ["queries"], film: "start/server", means: "a question that you send to the database" },
  { group: G.ask, word: "statement", forms: ["statements"], film: "package/alone", means: "one sentence of SQL: one order for Postgres" },
  { group: G.ask, word: "WHERE", forms: ["condition", "conditions"], film: "key/where", means: "picks rows: only those that fit what comes after it", more: "WHERE score > 20 means: only rows with a score above 20. What comes after WHERE is called the condition." },
  { group: G.ask, word: "id", forms: ["ids"], film: "key/key", means: "a number that belongs to only one row" },
  { group: G.ask, word: "primary key", film: "key/key", means: "the column that points at exactly one row. No value appears twice", more: "Usually it's the id. Postgres builds an index for it, all by itself." },
  { group: G.ask, word: "constraint", forms: ["constraints"], film: "key/key", means: "a rule for a table that nobody can break" },
  { group: G.ask, word: "unique", film: "key/q2", means: "a rule: no two rows may have the same value here" },
  { group: G.ask, word: "lower", means: "turns big letters into small ones: Ada becomes ada", forms: ["lower(name)"], film: "find/limits" },
  { group: G.ask, word: "null", means: "nothing: there's no value here. It isn't zero, and it isn't an empty text" },
  { group: G.ask, word: "setting", forms: ["settings", "pg_settings"], means: "a switch or a number, that changes how Postgres behaves" },
  { group: G.ask, word: "millisecond", forms: ["milliseconds"], means: "a thousandth of a second" },
  // words in SQL
  { group: G.sql, word: "SELECT", film: "table/ask", means: "show me. After it, you name the columns. The star * means: all of them" },
  { group: G.sql, word: "ORDER BY", means: "sorts the answer. DESC after it means: the biggest first" },
  { group: G.sql, word: "GROUP BY", means: "puts rows with the same value together, to count them or add them up" },
  { group: G.sql, word: "LIMIT", means: "stop after this many rows" },
  { group: G.sql, word: "LIKE", means: "compares a text with a pattern. % stands for any letters, or none" },
  { group: G.sql, word: "LEFT JOIN", means: "a join that keeps every row on the left, even without a partner" },
  { group: G.sql, word: "CREATE TABLE", means: "makes a new, empty table" },
  { group: G.sql, word: "CREATE INDEX", means: "builds a new sorted list for a column" },
  { group: G.sql, word: "DROP", forms: ["DROP TABLE", "DROP INDEX"], means: "throws a whole table or index away" },
  { group: G.sql, word: "TRUNCATE", means: "throws away all rows of a table at once" },
  { group: G.sql, word: "SAVEPOINT", forms: ["savepoint"], means: "a bookmark inside a transaction, that you can go back to" },
  // finding
  { group: G.tree, word: "index", forms: ["indexes"], film: "key/list", means: "a sorted list next to the table. It tells you where a row is", more: "Like the pages at the back of a book: look up the word, get the page number." },
  { group: G.tree, word: "B-tree", forms: ["B-trees"], film: "signs/root", means: "an index with signposts: root at the top, leaves at the bottom", more: "It's the normal kind of index in Postgres. The B doesn't officially stand for anything." },
  { group: G.tree, word: "leaf", forms: ["leaves"], film: "signs/leaf", means: "a page at the bottom of the tree, with a piece of the sorted list" },
  { group: G.tree, word: "signpost", forms: ["signposts", "sign", "signs"], film: "signs/sign", means: "a number, and the page to go to: “from 4 on, go to page 2”", more: "It doesn't have the row. It only sends you to the next page. In the manual: a downlink, on an internal page." },
  { group: G.tree, word: "root", film: "signs/root", means: "the page at the top of the tree. Every search starts there" },
  { group: G.tree, word: "level", forms: ["levels"], film: "signs/root", means: "one floor of the tree. A search reads one page on each floor" },
  { group: G.tree, word: "entry", forms: ["entries"], film: "signs/leaf", means: "one line in an index: a value, and the address of its row" },
  { group: G.tree, word: "key", film: "signs/leaf", means: "the value that an index is sorted by" },
  { group: G.tree, word: "split", forms: ["splits"], film: "signs/split", means: "a full page becomes two, and each has room again" },
  { group: G.tree, word: "skip scan", film: "find/q1", means: "jump from one first value to the next, instead of reading the whole index", more: "New in Postgres 18. An index on (last name, first name) can help with a first name, if there are only a few last names." },
  // changing
  { group: G.change, word: "transaction", forms: ["transactions"], film: "package/title", means: "a package of changes: all of them happen, or none" },
  { group: G.change, word: "BEGIN", film: "package/money", means: "opens a transaction: from here on, everything belongs together" },
  { group: G.change, word: "commit", forms: ["commits", "committed"], film: "package/commit", means: "I'm done, keep it. From now on, everybody can see the change" },
  { group: G.change, word: "rollback", forms: ["roll back", "rollbacks"], film: "package/rollback", means: "forget it. Everything in this transaction is gone" },
  { group: G.change, word: "transaction id", forms: ["transaction ids"], film: "package/number", means: "the number of a transaction. It's written onto every row it changes" },
  { group: G.change, word: "MVCC", forms: ["multi-version concurrency control"], film: "update/why", means: "keep many versions of a row, so that nobody has to wait", more: "Short for multi-version concurrency control." },
  { group: G.change, word: "xmin", film: "update/page", means: "the number of the transaction that wrote this copy of the row" },
  { group: G.change, word: "xmax", film: "update/page", means: "the number of the transaction that replaced, deleted or locked it. 0 means nobody", },
  { group: G.change, word: "pointer", forms: ["pointers"], film: "update/update", means: "an arrow: it says where to look next" },
  { group: G.change, word: "heap", film: "update/hot", means: "the word for the table itself, with all its rows, in no special order" },
  { group: G.change, word: "tuple", forms: ["tuples"], film: "update/hot", means: "one copy of a row. After an update, one row has two tuples" },
  { group: G.change, word: "HOT", forms: ["HOT update", "heap-only tuple"], film: "update/hot", means: "a cheap update: the new copy stays on the same page, no index is touched", more: "It works if no column with an index was changed, and if the page still has room." },
  { group: G.change, word: "indexed column", film: "update/hot", means: "a column that has an index" },
  { group: G.change, word: "dead row", forms: ["dead rows"], film: "update/clean", means: "an old copy that nobody can see any more. It still takes space" },
  { group: G.change, word: "VACUUM", film: "update/clean", means: "the cleaner: it removes dead rows, so their space can be used again" },
  { group: G.change, word: "VACUUM FULL", film: "bloat/tune", means: "writes the whole table again, without gaps. Nobody can use it until it's done" },
  { group: G.change, word: "bloat", forms: ["bloated"], film: "bloat/title", means: "a table that's much bigger than its data, because of dead rows and gaps" },
  { group: G.sql, word: "INSERT", film: "table/page", means: "adds a new row" },
  { group: G.sql, word: "UPDATE", film: "update/update", means: "changes a row. Really, it writes a new copy of it" },
  { group: G.sql, word: "DELETE", film: "update/page", means: "removes a row. Really, it only marks it as gone" },
  // not losing anything
  { group: G.wal, word: "WAL", forms: ["notebook", "write-ahead log"], film: "wal/note", means: "the notebook: every change is written down here first", more: "Short for write-ahead log. After a crash, Postgres reads it and repeats what was lost." },
  { group: G.wal, word: "checkpoint", forms: ["checkpoints"], film: "wal/checkpoint", means: "the moment when all changed pages are written to the table files", more: "After a crash, Postgres only has to repeat the notes since the last checkpoint." },
  { group: G.wal, word: "torn page", film: "wal/cost", means: "a page that was only half written when the power went out" },
  { group: G.wal, word: "crash", film: "wal/crash", means: "a program or a server stops suddenly, in the middle of its work" },
  { group: G.wal, word: "LSN", forms: ["pg_lsn"], film: "copies/play", means: "a place in the notebook: how many bytes were written before it", more: "Short for log sequence number. It looks like 0/1A2B3C." },
  { group: G.wal, word: "backup", forms: ["backups"], film: "copies/q2", means: "a copy from an earlier time, that you can go back to" },
  // who does the work
  { group: G.team, word: "server", forms: ["servers"], film: "start/server", means: "a program that waits for questions, and answers them", more: "The computer that it runs on is called a server, too." },
  { group: G.team, word: "client", film: "start/server", means: "the side that asks: your app, your website, or you" },
  { group: G.team, word: "connection", forms: ["connections"], film: "start/server", means: "an open line between you and Postgres, like a phone call" },
  { group: G.team, word: "process", forms: ["processes"], film: "team/worker", means: "a program that is running right now" },
  { group: G.team, word: "backend", forms: ["backends", "pg_backend_pid"], film: "team/worker", means: "the worker that answers one connection" },
  { group: G.team, word: "WAL writer", film: "team/helpers", means: "a helper: it brings the notes to the disk" },
  { group: G.team, word: "checkpointer", film: "team/helpers", means: "a helper: every few minutes, it writes all changed pages to the disk" },
  { group: G.team, word: "background writer", film: "team/helpers", means: "a helper: it writes a few changed pages to the disk, all day long" },
  { group: G.team, word: "autovacuum", forms: ["autovacuum launcher"], film: "bloat/when", means: "a helper that sends out the cleaner, when there are enough dead rows" },
  { group: G.team, word: "shared memory", film: "team/kitchen", means: "the part of the memory that all workers of Postgres use together" },
  { group: G.team, word: "shared buffers", forms: ["the desk", "shared_buffers", "pg_buffercache"], film: "memory/desk", means: "the desk: the pages that Postgres has in memory right now" },
  { group: G.team, word: "buffer", forms: ["buffers"], film: "team/kitchen", means: "a spot in memory, for exactly one page" },
  { group: G.team, word: "dirty", forms: ["dirty page", "dirty pages"], film: "memory/changed", means: "changed in memory, but not yet written to the disk" },
  { group: G.team, word: "pooler", film: "team/q1", means: "lets many clients share a few connections", more: "PgBouncer is the best-known one." },
  { group: G.team, word: "operating system", film: "memory/q1", means: "the program below all the others: Linux, Windows, or macOS" },
  // many people at once
  { group: G.many, word: "lock", forms: ["locks", "locked"], film: "locks/title", means: "“this is mine for a moment, please wait”" },
  { group: G.many, word: "deadlock", forms: ["deadlocks"], film: "locks/deadlock", means: "two people wait for each other. Without help, they'd wait forever" },
  { group: G.many, word: "lock timeout", forms: ["lock_timeout"], film: "locks/q1", means: "how long you're ready to wait for a lock" },
  { group: G.many, word: "idle in transaction", film: "locks/q2", means: "somebody opened a transaction, and now does nothing" },
  { group: G.many, word: "FOR UPDATE", film: "snapshots/q2", means: "locks the rows that you read, because you're going to change them" },
  { group: G.many, word: "snapshot", forms: ["snapshots", "photo", "photos"], film: "snapshots/photo", means: "a photo of the moment: which transactions are finished, and which aren't" },
  { group: G.many, word: "isolation level", forms: ["isolation levels"], film: "snapshots/title", means: "how much you notice of the others, while you work" },
  { group: G.many, word: "read committed", film: "snapshots/usual", means: "the normal mode: a new photo for every query" },
  { group: G.many, word: "read uncommitted", film: "snapshots/q1", means: "seeing changes that aren't finished. Postgres never does that" },
  { group: G.many, word: "repeatable read", film: "snapshots/strict", means: "one photo for the whole transaction: ask twice, get the same answer" },
  { group: G.many, word: "serializable", film: "snapshots/conflict", means: "the strictest mode: as if everybody came one after the other" },
  // making a plan
  { group: G.plan, word: "plan", forms: ["plans"], film: "explain/title", means: "the list of steps that Postgres takes to answer a query" },
  { group: G.plan, word: "planner", film: "plans/title", means: "the part of Postgres that decides how to find the answer" },
  { group: G.plan, word: "EXPLAIN", film: "explain/title", means: "shows the plan, without running the query" },
  { group: G.plan, word: "EXPLAIN ANALYZE", film: "explain/real", means: "runs the query, and shows what really happened" },
  { group: G.plan, word: "ANALYZE", film: "plans/q1", means: "takes a new sample of a table, so the planner can guess better", more: "Together with EXPLAIN, the same word means something else: really run the query." },
  { group: G.plan, word: "seq scan", film: "explain/scan", means: "read the whole table, one page after the other", more: "Seq is short for sequential." },
  { group: G.plan, word: "index scan", film: "explain/scan", means: "go down the tree, and then straight to the row" },
  { group: G.plan, word: "cost", film: "explain/numbers", means: "points, to compare two plans. They're not seconds" },
  { group: G.plan, word: "width", film: "explain/numbers", means: "how many bytes one row has, more or less" },
  { group: G.plan, word: "loops", film: "explain/real", means: "how often a step was repeated" },
  { group: G.plan, word: "sample", film: "plans/guess", means: "a small part of the rows, to guess the rest" },
  { group: G.plan, word: "statistics", film: "plans/guess", means: "notes about a table: how many different values, and which are common" },
  { group: G.plan, word: "join", forms: ["joins"], film: "joins/open", means: "puts two tables together: which order belongs to which person?" },
  { group: G.plan, word: "nested loop", film: "joins/loop", means: "for every row on the left, look for its partners on the right" },
  { group: G.plan, word: "hash", film: "joins/hash", means: "a number calculated from a value. The same value always gives the same number" },
  { group: G.plan, word: "hash table", forms: ["hash join"], film: "joins/hash", means: "boxes with numbers. The hash of a value says which box it's in" },
  { group: G.plan, word: "merge join", film: "joins/merge", means: "walk along two sorted lists at the same time, like a zipper" },
  { group: G.plan, word: "work_mem", forms: ["work mem"], film: "joins/memory", means: "how much memory one sort or one hash table may use" },
  // really ahead
  { group: G.far, word: "wraparound", film: "numbers/title", means: "the transaction numbers are used up, and start again from the beginning" },
  { group: G.far, word: "freeze", forms: ["frozen", "freezing"], film: "numbers/freeze", means: "a mark on an old row: everybody can see it, forever" },
  { group: G.far, word: "age", film: "numbers/circle", means: "how many transactions ago a row was written" },
  { group: G.far, word: "replication", film: "copies/title", means: "a second server repeats every change, so it's always a copy" },
  { group: G.far, word: "primary", film: "copies/stream", means: "the main server: the only one that you can change something on" },
  { group: G.far, word: "standby", film: "copies/stream", means: "the copy: it repeats every note, and waits for an emergency" },
  { group: G.far, word: "replication slot", film: "numbers/q2", means: "a bookmark in the notebook: another server has read up to here", more: "Postgres keeps all the notes after the bookmark. So a forgotten one can fill the disk." },
  { group: G.far, word: "logical decoding", film: "copies/changes", means: "translates the notes back into rows, so other programs can read them" },
];

const BIG = new Set(["SELECT", "ORDER BY", "GROUP BY", "LIMIT", "LIKE", "LEFT JOIN", "CREATE TABLE", "CREATE INDEX", "DROP", "DROP TABLE", "DROP INDEX", "TRUNCATE", "SAVEPOINT", "GB", "WHERE", "BEGIN", "HOT", "WAL", "LSN", "MB", "INSERT", "UPDATE", "DELETE", "ANALYZE", "EXPLAIN"]);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const forms = WORDS.flatMap((w) => [w.word, ...(w.forms ?? [])].map((f) => ({ f, w }))).sort((a, b) => b.f.length - a.f.length);
const find = new RegExp(`(?<![\\w-])(${forms.map(({ f }) => escape(f)).join("|")})(?![\\w-])`, "gi");
const byForm = (text: string) => {
  const exact = forms.find(({ f }) => f === text);
  // “where” and “hot” are normal words; WHERE and HOT are not
  return (exact ?? forms.find(({ f }) => !BIG.has(f) && f.toLowerCase() === text.toLowerCase()))?.w ?? null;
};

/** Here, a word has its everyday meaning, and the entry would explain the wrong thing. */
const EVERYDAY = /a photo is a file|this page|lab page|in a row\b|dirty dishes|the path splits|the pages at the back of a book|a small table of its own|a notebook, written in pen|a small notebook|everything is in the notebook|the slot a limit|what they cost/gi;

/** Cuts a text into plain parts and words with an entry. Only the first use of each word is marked. */
export function marked(text: string, seen = new Set<Word>()): (string | { text: string; word: Word })[] {
  const out: (string | { text: string; word: Word })[] = [];
  const everyday = [...text.matchAll(EVERYDAY)].map((m) => [m.index, m.index + m[0].length]);
  let last = 0;
  for (const m of text.matchAll(find)) {
    const word = byForm(m[0]);
    if (!word || seen.has(word) || everyday.some(([a, b]) => m.index >= a && m.index < b)) continue;
    seen.add(word);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ text: m[0], word });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export type Heard = { word: Word; at: number };

/** The words of one lesson, and when the narrator says each of them for the first time. */
export function heardIn({ script, timings }: Episode): Heard[] {
  const seen = new Set<Word>();
  const out: Heard[] = [];
  for (const scene of script.scenes)
    for (const [id, text] of scene.lines) {
      const [a, b] = timings.lines[id];
      let pos = 0;
      for (const part of marked(text, seen)) {
        const s = typeof part === "string" ? part : part.text;
        if (typeof part !== "string") out.push({ word: part.word, at: a + (b - a) * (pos / text.length) });
        pos += s.length;
      }
    }
  return out;
}
