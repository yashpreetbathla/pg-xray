import { duo } from "./facts";
import { BIG, CROWD, ORDERS, PEOPLE, QUERIES, STEPS, WARM } from "./steps";
import type { Stop } from "./types";

export const tableStops: Record<string, Stop> = {
  ask: {
    view: "table",
    title: "Ask it something",
    ask: "Pick one, or change the sentence and see what happens.",
    setup: [],
    sql: "SELECT * FROM users;",
    chips: [
      { label: "everything", sql: "SELECT * FROM users;" },
      { label: "only names", sql: "SELECT name FROM users;" },
      { label: "more than 25 points", sql: "SELECT name, score FROM users\nWHERE score > 25;" },
      { label: "best first", sql: "SELECT name, score FROM users\nORDER BY score DESC;" },
    ],
    after: "That's a real answer from a real Postgres. You just spoke SQL.",
  },
  page: {
    view: "page",
    title: "Where will linus go?",
    ask: "Five rows, five slots. You add one more.",
    setup: [],
    sql: STEPS.insert,
    guess: { options: ["Into slot 1, everyone moves up", "Into a new slot 6", "Onto a new page"], right: 1, why: "A new slot at the top, and the row goes into the free space. Nobody has to move." },
  },
  address: {
    view: "table",
    title: "Ask for the address",
    ask: "ctid is there in every table. You only see it if you ask.",
    setup: [STEPS.insert],
    sql: "SELECT ctid, name FROM users;",
    chips: [
      { label: "every address", sql: "SELECT ctid, name FROM users;" },
      { label: "who lives at (0,5)?", sql: "SELECT * FROM users\nWHERE ctid = '(0,5)';" },
      { label: "nobody home?", sql: "SELECT * FROM users\nWHERE ctid = '(0,7)';" },
    ],
    after: "Page, then slot. That's how Postgres itself finds a row.",
  },
};

export const updateStops: Record<string, Stop> = {
  update: {
    view: "page",
    title: "Run the update",
    ask: "Give ada one more point. Then run it again, and again.",
    setup: [],
    sql: STEPS.hot,
    chips: [
      { label: "one more point", sql: STEPS.hot },
      { label: "delete grace", sql: "DELETE FROM users\nWHERE id = 2;" },
      { label: "update, then undo", sql: "BEGIN;\nUPDATE users SET score = 0 WHERE id = 3;\nROLLBACK;" },
    ],
    after: "Those are the real transaction numbers, from the real page.",
    link: { href: "#lab/hot-update", label: "See every byte in the lab" },
  },
  hot: {
    view: "index",
    title: "Change an email",
    ask: "Only the email changes. The table has an index on id, and one on email.",
    setup: [STEPS.hot],
    sql: STEPS.email,
    guess: { options: ["None", "Only the one on email", "Both"], right: 2, why: "The new copy has a new address, so both indexes need it. Even the one on id, and id didn't change." },
    link: { href: "#lab/indexed-update", label: "See every byte in the lab" },
  },
  clean: {
    view: "page",
    title: "Clean it up",
    ask: "Two dead rows. Watch slot 1 and slot 2.",
    setup: [STEPS.hot, STEPS.email],
    sql: STEPS.vacuum,
    chips: [
      { label: "VACUUM", sql: STEPS.vacuum },
      { label: "add linus", sql: STEPS.insert },
      { label: "one more point", sql: STEPS.hot },
    ],
    after: "Now add linus. Guess which slot it gets.",
    link: { href: "#lab/vacuum", label: "See every byte in the lab" },
  },
};

export const walStops: Record<string, Stop> = {
  note: {
    view: "wal",
    title: "Read the real notes",
    ask: "Add one row to a table with two indexes. How many notes will Postgres write?",
    setup: WARM,
    sql: STEPS.insert,
    guess: { options: ["One", "Two", "Four"], right: 2, why: "One for the row, one for each index, and one that says: saved." },
    chips: [
      { label: "one more point", sql: STEPS.hot },
      { label: "delete grace", sql: "DELETE FROM users\nWHERE id = 2;" },
      { label: "just read", sql: "SELECT * FROM users;" },
    ],
  },
  crash: {
    view: "crash",
    title: "A moment earlier",
    ask: "The plug is pulled before Postgres said “saved”. It starts again. Is linus there?",
    setup: [],
    sql: "",
    guess: { options: ["Yes, the row is back", "No, the row is gone"], right: 1, why: "The note never reached the disk. This is what a real server had left after a real crash." },
    link: { href: "#insert", label: "Pull the plug yourself" },
  },
  cost: {
    view: "runs",
    title: "What does it cost?",
    ask: "Run the update. Then a checkpoint. Then the same update again.",
    setup: BIG,
    sql: STEPS.hot,
    chips: [
      { label: "update", sql: STEPS.hot },
      { label: "checkpoint", sql: "CHECKPOINT;" },
    ],
    after: "Keep going: update, checkpoint, update.",
    link: { href: "#lab/checkpoint", label: "See every byte in the lab" },
  },
};

const CACHE = "CREATE EXTENSION IF NOT EXISTS pg_buffercache;";
const COUNT_CITY = "SELECT count(*) FROM people WHERE city = 7;";
const DIRTY = "SELECT count(*) AS dirty_pages\nFROM pg_buffercache WHERE isdirty;";
const PAIR: [string, string] = ["you", "somebody else"];

export const findStops: Record<string, Stop> = {
  tree: {
    view: "tree",
    title: "Walk down the tree",
    ask: "Any id from 1 to 200,000. Change the number, and go again.",
    setup: PEOPLE,
    sql: QUERIES.byId,
    chips: [
      { label: "the first", sql: "SELECT * FROM people WHERE id = 1;" },
      { label: "the last", sql: "SELECT * FROM people WHERE id = 200000;" },
      { label: "one that isn't there", sql: "SELECT * FROM people WHERE id = 200001;" },
    ],
    after: "These are the real pages of the index. It's always the same number of steps.",
  },
  jump: {
    view: "plan",
    title: "Search by name",
    ask: "The table has 1,274 pages. There's an index on id, but none on name.",
    setup: PEOPLE,
    sql: QUERIES.byName,
    guess: { options: ["4 pages", "About 100 pages", "All 1,274 pages"], right: 2, why: "Without an index, it can't know where to look. So it looks everywhere. Now search by id." },
    chips: [
      { label: "by id", sql: QUERIES.byId },
      { label: "by name", sql: QUERIES.byName },
      { label: "build an index on name", sql: "CREATE INDEX people_name_idx ON people (name);" },
    ],
  },
  limits: {
    view: "plan",
    title: "Does the index help?",
    ask: "There's an index on name. The query asks for lower(name).",
    setup: [...PEOPLE, "CREATE INDEX people_name_idx ON people (name);"],
    sql: "SELECT * FROM people\nWHERE lower(name) = 'user7';",
    guess: { options: ["Yes, name has an index", "No, it reads everything"], right: 1, why: "The index is sorted by name, not by lower(name). So build one that is, and ask again." },
    chips: [
      { label: "index on lower(name)", sql: "CREATE INDEX people_lower_idx ON people (lower(name));\nANALYZE people;" },
      { label: "ask again", sql: "SELECT * FROM people\nWHERE lower(name) = 'user7';" },
    ],
  },
};

export const memoryStops: Record<string, Stop> = {
  desk: {
    view: "plan",
    title: "Run it twice",
    ask: "The desk is empty now. Run the query, and look at the bar. Then run it again.",
    setup: [...PEOPLE, CACHE, "SELECT pg_buffercache_evict_relation('people');"],
    sql: COUNT_CITY,
    chips: [
      { label: "run it", sql: COUNT_CITY },
      { label: "clear the desk", sql: "DO $$ BEGIN\n  PERFORM pg_buffercache_evict_relation('people');\nEND $$;" },
    ],
    after: "Orange came from outside. Without orange, everything was already on the desk.",
  },
  full: {
    view: "table",
    title: "Read the counters",
    ask: "How often was each page used lately? It never goes higher than 5.",
    setup: [...PEOPLE, CACHE, COUNT_CITY],
    sql: "SELECT usagecount AS counter, count(*) AS pages\nFROM pg_buffercache WHERE relfilenode IS NOT NULL\nGROUP BY 1 ORDER BY 1;",
    chips: [
      { label: "the counters", sql: "SELECT usagecount AS counter, count(*) AS pages\nFROM pg_buffercache WHERE relfilenode IS NOT NULL\nGROUP BY 1 ORDER BY 1;" },
      { label: "what's on the desk?", sql: "SELECT c.relname AS name, count(*) AS pages\nFROM pg_buffercache b JOIN pg_class c\n  ON b.relfilenode = pg_relation_filenode(c.oid)\nGROUP BY 1 ORDER BY 2 DESC LIMIT 6;" },
      { label: "use people once more", sql: COUNT_CITY },
    ],
    after: "A low counter means: this page may have to go soon.",
  },
  changed: {
    view: "table",
    title: "Make some pages dirty",
    ask: "Count the dirty pages, change some rows, and count again.",
    setup: [...PEOPLE, CACHE, "CHECKPOINT;"],
    sql: DIRTY,
    chips: [
      { label: "count", sql: DIRTY },
      { label: "change 5,000 rows", sql: "UPDATE people SET city = 1 WHERE id <= 5000;" },
      { label: "checkpoint", sql: "CHECKPOINT;" },
    ],
    after: "Now change some rows and count. Then a checkpoint, and count again.",
  },
};

export const lockStops: Record<string, Stop> = {
  wait: {
    view: "duo",
    title: "Play both people",
    ask: "Two connections, and the score of ada is 10. Go step by step.",
    setup: [],
    sql: "",
    duo: { steps: duo.wait, names: PAIR },
    guess: { before: 2, options: ["Both changes go through at once", "The second one has to wait", "The second one gets an error"], right: 1, why: "It waits, until you commit or roll back." },
    after: "It went on by itself, and added its point to yours. Ten, eleven, twelve.",
  },
  lock: {
    view: "page",
    title: "Find the lock",
    ask: "This only locks ada. Nothing is changed. Watch xmax.",
    setup: [],
    sql: "BEGIN;\nSELECT * FROM users WHERE id = 1 FOR UPDATE;\nCOMMIT;",
    chips: [
      { label: "lock ada", sql: "BEGIN;\nSELECT * FROM users WHERE id = 1 FOR UPDATE;\nCOMMIT;" },
      { label: "lock everybody", sql: "BEGIN;\nSELECT * FROM users FOR UPDATE;\nCOMMIT;" },
      { label: "change ada", sql: STEPS.hot },
    ],
    after: "There's a number in xmax. But the row isn't crossed out: it's alive.",
  },
  deadlock: {
    view: "duo",
    title: "Build a deadlock",
    ask: "Id 1 is ada, id 2 is grace. Each of you takes one, and then wants the other.",
    setup: [],
    sql: "",
    duo: { steps: duo.deadlock, names: PAIR },
    guess: { before: 5, options: ["Both wait forever", "One of them gets an error", "Both get an error"], right: 1, why: "After one second of waiting, Postgres looks for a circle. It found one, and stopped you. The other one could go on." },
  },
};

export const snapshotStops: Record<string, Stop> = {
  photo: {
    view: "table",
    title: "Take a photo",
    ask: "This is all that Postgres writes down.",
    setup: [],
    sql: "SELECT pg_current_snapshot() AS photo;",
    chips: [
      { label: "a photo", sql: "SELECT pg_current_snapshot() AS photo;" },
      { label: "with a change of my own", sql: "BEGIN;\nUPDATE users SET score = 11 WHERE id = 1;\nSELECT pg_current_xact_id() AS me, pg_current_snapshot() AS photo;" },
    ],
    after: "Everything before the first number is finished. From the second number on, nothing counts yet. The end lists who is still running: nobody, right now.",
  },
  usual: {
    view: "duo",
    title: "Read twice",
    ask: "The normal mode: read committed.",
    setup: [],
    sql: "",
    duo: { steps: duo.committed, names: PAIR },
    guess: { before: 3, options: ["Still 10", "11"], right: 1, why: "A new query, a new photo. And by now, the other one was finished." },
  },
  strict: {
    view: "duo",
    title: "Read twice, strictly",
    ask: "The same story, in repeatable read.",
    setup: [],
    sql: "",
    duo: { steps: duo.repeatable, names: PAIR },
    guess: { before: 3, options: ["Still 10", "11"], right: 0, why: "One photo for the whole transaction. Now go on, and try to change that row." },
    after: "You can't change a row that has already moved on. So Postgres stops you, and no point gets lost.",
  },
};

export const bloatStops: Record<string, Stop> = {
  size: {
    view: "size",
    title: "Make it grow",
    ask: "100,000 rows on about 640 pages. Update all of them.",
    setup: CROWD,
    sql: "UPDATE people SET city = city + 1;",
    chips: [
      { label: "update all", sql: "UPDATE people SET city = city + 1;" },
      { label: "VACUUM", sql: "VACUUM people;" },
      { label: "VACUUM FULL", sql: "VACUUM FULL people;" },
    ],
    after: "Now VACUUM, and then update all again. Does it grow this time?",
  },
  when: {
    view: "table",
    title: "When does it start?",
    ask: "50 rows, plus 20 percent. Try other sizes.",
    setup: [],
    sql: "SELECT size, 50 + size / 5 AS starts_at\nFROM (VALUES (1000), (1000000), (100000000)) AS t (size);",
    chips: [
      { label: "with 20 percent", sql: "SELECT size, 50 + size / 5 AS starts_at\nFROM (VALUES (1000), (1000000), (100000000)) AS t (size);" },
      { label: "with 1 percent", sql: "SELECT size, 50 + size / 100 AS starts_at\nFROM (VALUES (1000), (1000000), (100000000)) AS t (size);" },
      { label: "the real settings", sql: "SELECT name, setting FROM pg_settings\nWHERE name LIKE 'autovacuum_vacuum%' ORDER BY 1 LIMIT 8;" },
    ],
    after: "20 million dead rows, before anybody comes. That's a lot of dirty dishes.",
  },
  blocked: {
    view: "duo",
    title: "The old photo",
    ask: "You open a transaction, and forget it. Somebody else changes all five rows.",
    setup: [],
    sql: "",
    duo: { steps: duo.oldquery, names: PAIR },
    guess: { before: 3, options: ["All five", "None of them"], right: 1, why: "0 removed. Your old photo could still need them. Now end your transaction." },
    after: "The moment you were gone, all five could be removed.",
  },
};

export const planStops: Record<string, Stop> = {
  choice: {
    view: "plan",
    title: "Read, or jump?",
    ask: "id has an index. You ask for 90 percent of the table.",
    setup: PEOPLE,
    sql: QUERIES.most,
    guess: { options: ["It uses the index", "It reads the whole table"], right: 1, why: "Reading everything once is cheaper than all those jumps. Ask for less, and watch it change its mind." },
    chips: [
      { label: "half of it", sql: "SELECT * FROM people WHERE id < 100000;" },
      { label: "a few", sql: "SELECT * FROM people WHERE id < 1000;" },
      { label: "one", sql: QUERIES.byId },
    ],
  },
  wrong: {
    view: "plan",
    title: "Catch the mistake",
    ask: "City 7 and country 0. Postgres expects about 800 people.",
    setup: PEOPLE,
    sql: QUERIES.city,
    guess: { options: ["About 800, as expected", "4,000"], right: 1, why: "Five times more. The two columns belong together, but Postgres doesn't know it. Tell it, and ask again." },
    chips: [
      { label: "tell it", sql: "CREATE STATISTICS city_country (dependencies)\nON city, country FROM people;\nANALYZE people;" },
      { label: "ask again", sql: QUERIES.city },
    ],
  },
};

export const joinStops: Record<string, Stop> = {
  loop: {
    view: "plan",
    title: "Five people",
    ask: "People on one side, their orders on the other.",
    setup: [...PEOPLE, ...ORDERS],
    sql: QUERIES.five,
    chips: [
      { label: "5 people", sql: QUERIES.five },
      { label: "50 people", sql: QUERIES.five.replace("<= 5;", "<= 50;") },
    ],
    after: "Two index boxes under one loop: take a person, look up the orders, repeat.",
  },
  hash: {
    view: "plan",
    title: "Everybody",
    ask: "200,000 people, 100,000 orders. Which way?",
    setup: [...PEOPLE, ...ORDERS],
    sql: QUERIES.everybody,
    guess: { options: ["The loop", "The hash join"], right: 1, why: "Both tables are read once, from start to end. No jumps at all." },
    chips: [
      { label: "everybody", sql: QUERIES.everybody },
      { label: "only 5", sql: QUERIES.five },
    ],
  },
  merge: {
    view: "plan",
    title: "The first ten",
    ask: "Sorted by person, and only ten rows.",
    setup: [...PEOPLE, ...ORDERS],
    sql: QUERIES.firstTen,
    chips: [
      { label: "the first 10", sql: QUERIES.firstTen },
      { label: "the first 1,000", sql: QUERIES.firstTen.replace("LIMIT 10;", "LIMIT 1000;") },
    ],
    after: "Two sorted lists, and it stopped after ten matches. Look how few rows it read.",
  },
  memory: {
    view: "plan",
    title: "Too little memory",
    ask: "The same join, with only 256 kilobytes for the hash table.",
    setup: [...PEOPLE, ...ORDERS],
    sql: `SET work_mem = '256kB';\n${QUERIES.everybody}`,
    chips: [
      { label: "256 kB", sql: `SET work_mem = '256kB';\n${QUERIES.everybody}` },
      { label: "64 MB", sql: `SET work_mem = '64MB';\n${QUERIES.everybody}` },
    ],
    after: "Look into the box that builds the hash table: it had to be cut into parts.",
  },
};

const AGES = "SELECT name, xmin, age(xmin) FROM users;";
export const numberStops: Record<string, Stop> = {
  circle: {
    view: "table",
    title: "How old are they?",
    ask: "age counts the steps since the row was written.",
    setup: [],
    sql: AGES,
    chips: [
      { label: "how old?", sql: AGES },
      { label: "use up 1,000 numbers", sql: "DO $$ BEGIN\n  FOR i IN 1..1000 LOOP\n    PERFORM pg_current_xact_id(); COMMIT;\n  END LOOP;\nEND $$;" },
    ],
    after: "Now use up some numbers, and ask again.",
  },
  freeze: {
    view: "page",
    title: "Freeze them",
    ask: "Watch xmin.",
    setup: [],
    sql: "VACUUM (FREEZE) users;",
    chips: [
      { label: "freeze", sql: "VACUUM (FREEZE) users;" },
      { label: "one more point for ada", sql: STEPS.hot },
    ],
    after: "Now give ada a point. Is the new copy frozen, too?",
    link: { href: "#lab/freeze", label: "See every byte in the lab" },
  },
  watch: {
    view: "table",
    title: "The number to watch",
    ask: "The age of the oldest number in every database.",
    setup: [],
    sql: "SELECT datname AS name, age(datfrozenxid) AS age,\n  2147483647 - age(datfrozenxid) AS steps_left\nFROM pg_database;",
    after: "This Postgres is only a few seconds old. On a real server, set an alarm for this.",
  },
};

export const copyStops: Record<string, Stop> = {
  stream: {
    view: "wal",
    title: "What travels?",
    ask: "Change something. Every note below would go to the standby.",
    setup: WARM,
    sql: "DELETE FROM users\nWHERE id = 2;",
    chips: [
      { label: "delete grace", sql: "DELETE FROM users\nWHERE id = 2;" },
      { label: "add linus", sql: STEPS.insert },
      { label: "one more point", sql: STEPS.hot },
      { label: "just read", sql: "SELECT * FROM users;" },
    ],
    after: "A few bytes, and the other server can do exactly the same.",
  },
  standby: {
    view: "duo",
    title: "Two servers",
    ask: "Add linus on the primary, and look on the standby.",
    setup: [],
    sql: "",
    duo: { steps: duo.standby, names: ["primary", "standby"] },
    guess: { before: 4, options: ["Yes, it deletes the row", "No, it only reads"], right: 1, why: "Its pages are an exact copy. With one change of its own, they wouldn't be any more." },
  },
  changes: {
    view: "duo",
    title: "Read the translation",
    ask: "You make two changes. Somebody else reads them out of the notes.",
    setup: [],
    sql: "",
    duo: { steps: duo.logical, names: ["you", "the reader"] },
    after: "The same notes, but now they're rows again. Any program can use them.",
  },
};
