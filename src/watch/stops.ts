import { duo } from "./facts";
import { BIG, CROWD, GROW, ORDERS, PEOPLE, QUERIES, STEPS, WARM } from "./steps";
import type { Chip, Stop } from "./types";

/** Every ready-made statement comes with a sentence that says what it asks for. */
const chip = (label: string, sql: string, says: string): Chip => ({ label, sql, says });

const PAIR: [string, string] = ["you", "somebody else"];
const CACHE = "CREATE EXTENSION IF NOT EXISTS pg_buffercache;";

const ONE_MORE = chip("one more point", STEPS.hot, "In the table users, make the score one bigger, but only for the row with id 1. That's ada.");
const DELETE_GRACE = chip("delete grace", "DELETE FROM users\nWHERE id = 2;", "Remove the row with id 2. That's grace.");
const ADD_LINUS = chip("add linus", STEPS.insert, "Add one new row: id 6, the name linus, an email, and 60 points.");
const NEW_EMAIL = chip("change an email", STEPS.email, "Write a new email into the row with id 2. That's grace.");
const CLEAN_USERS = chip("VACUUM", STEPS.vacuum, "Send the cleaner to the table users.");
const JUST_READ = chip("just read", "SELECT * FROM users;", "Show everything from users. Nothing is changed.");
const BY_ID = chip("by id", QUERIES.byId, "Find the person with the id 137042.");
const BY_NAME = chip("by name", QUERIES.byName, "Find the person with the name user137042.");

// ---------------------------------------------------------------- from zero

export const startStops: Record<string, Stop> = {
  bytes: {
    view: "table",
    title: "Count the bytes",
    ask: "How many bytes does the name ada need? Then try your own name.",
    setup: [],
    sql: "SELECT octet_length('ada') AS bytes;",
    says: "Count the bytes of the text ada. Octet is an old word for byte.",
    chips: [
      chip("a longer word", "SELECT octet_length('Postgres') AS bytes;", "Count the bytes of the word Postgres."),
      chip("é", "SELECT octet_length('é') AS bytes;", "One letter, but with an accent."),
      chip("an emoji", "SELECT octet_length('🐘') AS bytes;", "One little elephant."),
      chip("a number", "SELECT pg_column_size(137042) AS bytes;", "How much space does this number need, inside a table?"),
      chip("a very long word", "SELECT octet_length(repeat('a', 102400)) AS bytes,\n  pg_size_pretty(102400::bigint) AS nicer;", "Write the letter a 102,400 times, and count. pg_size_pretty turns bytes into kilobytes (kB) or megabytes (MB)."),
    ],
    after: "Plain letters are one byte each. Special ones need more.",
  },
  file: {
    view: "table",
    title: "Find the file",
    ask: "Where does Postgres keep the table users?",
    setup: [],
    sql: "SELECT pg_relation_filepath('users') AS file;",
    says: "In which file is the table users? A relation is their word for a table or an index.",
    chips: [
      chip("how big?", "SELECT pg_relation_size('users') AS bytes;", "How many bytes does this file have?"),
      chip("with its indexes", "SELECT pg_size_pretty(pg_total_relation_size('users')) AS size;", "The table has two sorted lists next to it, the indexes. How big is all of that together? pg_size_pretty writes big numbers in a nicer way."),
      chip("everything together", "SELECT pg_size_pretty(pg_database_size(current_database())) AS size;", "How big are all the files of this database together?"),
    ],
    after: "It's really just a file. Five people, and it already has 8,192 bytes. You'll soon see why.",
  },
  server: {
    view: "table",
    title: "Say hello",
    ask: "The server is waiting for you, right here in your browser.",
    setup: [],
    sql: "SELECT 'hello, ' || 'Postgres' AS answer;",
    says: "Glue two texts together, and send them back. The two lines || are the glue.",
    chips: [
      chip("who are you?", "SELECT split_part(version(), ' on ', 1) AS answer;", "Which version of Postgres is this?"),
      chip("what time is it?", "SELECT now()::time(0) AS answer;", "What does the clock of the server say?"),
      chip("6 times 7", "SELECT 6 * 7 AS answer;", "It can calculate, too."),
      chip("since when?", "SELECT to_char(pg_postmaster_start_time(), 'HH24:MI:SS') AS running_since;", "When did this server start? The postmaster is the first program of Postgres, the one that starts all the others."),
    ],
    after: "You sent a query. The server sent an answer. That's all that ever happens between the two of you.",
  },
};

export const tableStops: Record<string, Stop> = {
  ask: {
    view: "table",
    title: "Ask it something",
    ask: "Pick one, or change the sentence and see what happens.",
    setup: [],
    sql: "SELECT * FROM users;",
    chips: [
      chip("everything", "SELECT * FROM users;", "Show me every column of every row in users. The star means: all columns."),
      chip("only names", "SELECT name FROM users;", "Show me only the column name."),
      chip("more than 25 points", "SELECT name, score FROM users\nWHERE score > 25;", "Name and score, but only for rows with a score above 25."),
      chip("best first", "SELECT name, score FROM users\nORDER BY score DESC;", "Sort them by score. DESC is short for descending: the biggest first."),
      chip("how many?", "SELECT count(*) FROM users;", "Count the rows."),
      chip("the average", "SELECT avg(score)::int AS average FROM users;", "Add up all the scores, and divide by the number of rows. ::int means: as a whole number."),
      chip("names with an a", "SELECT name FROM users\nWHERE name LIKE '%a%';", "LIKE compares with a pattern. The % stands for any letters, or none."),
    ],
    after: "That's a real answer from a real Postgres. You just spoke SQL.",
  },
  page: {
    view: "page",
    title: "Where will linus go?",
    ask: "Five rows, five slots. You add one more.",
    setup: [],
    sql: STEPS.insert,
    says: ADD_LINUS.says,
    guess: { options: ["Into slot 1, everyone moves up", "Into a new slot 6", "Onto a new page"], right: 1, why: "A new slot at the top, and the row goes into the free space. Nobody has to move." },
    chips: [
      chip("add one more", "INSERT INTO users\nVALUES (7, 'margaret', 'margaret@hamilton.dev', 70);", "Add another row, with the id 7."),
      chip("add three at once", "INSERT INTO users VALUES\n  (8, 'alan', 'alan@turing.dev', 80),\n  (9, 'radia', 'radia@perlman.dev', 90),\n  (10, 'tim', 'tim@lee.dev', 15);", "One statement can add several rows."),
    ],
  },
  address: {
    view: "table",
    title: "Ask for the address",
    ask: "ctid is there in every table. You only see it if you ask.",
    setup: [STEPS.insert],
    sql: "SELECT ctid, name FROM users;",
    chips: [
      chip("every address", "SELECT ctid, name FROM users;", "Show the address and the name of every row."),
      chip("who lives at (0,5)?", "SELECT * FROM users\nWHERE ctid = '(0,5)';", "Show the row on page 0, in slot 5."),
      chip("nobody home?", "SELECT * FROM users\nWHERE ctid = '(0,7)';", "Show the row on page 0, in slot 7. Is there one?"),
      chip("move ada", "UPDATE users SET score = 11 WHERE name = 'ada';\nSELECT ctid, name FROM users;", "Change ada, and then ask for all addresses again. Look at ada's address."),
    ],
    after: "Page, then slot. That's how Postgres itself finds a row.",
  },
  play: {
    view: "table",
    title: "Play with it",
    ask: "Try them all. Then change something, and run it again.",
    setup: [STEPS.insert],
    sql: "SELECT upper(name) AS name, score FROM users;",
    says: "Upper turns small letters into big ones.",
    chips: [
      chip("your own table", "DROP TABLE IF EXISTS pets;\nCREATE TABLE pets (name text, legs int);\nINSERT INTO pets VALUES ('cat', 4), ('bird', 2), ('snake', 0);\nSELECT * FROM pets;", "If there is a table called pets already, throw it away. Then make a new one with two columns: a text and a whole number (int). Add three rows, and show them."),
      chip("how many pages?", "SELECT pg_relation_size('users') / 8192 AS pages;", "The size of the file, divided by the size of one page."),
      chip("add 1,000 rows", "INSERT INTO users\nSELECT g, 'user' || g, 'user' || g || '@x.dev', 0\nFROM generate_series(1001, 2000) AS g;\nSELECT pg_relation_size('users') / 8192 AS pages;", "generate_series counts from 1001 to 2000. For each number, add one row. Then count the pages."),
      chip("who is on which page?", "SELECT (ctid::text::point)[0]::int AS page, count(*) AS rows\nFROM users GROUP BY 1 ORDER BY 1 LIMIT 8;", "Take the page out of every address, and count how many rows live on each page. GROUP BY puts equal ones together."),
      chip("the free space", "SELECT lower, upper, upper - lower AS free_bytes\nFROM page_header(get_raw_page('users', 0));", "Read the first page as raw bytes. The slots end at lower. The rows begin at upper. In between, there's free space."),
    ],
    after: "These all work on the lab page, too. There, you see every byte.",
    link: { href: "#lab", label: "Open the lab" },
  },
};

export const keyStops: Record<string, Stop> = {
  key: {
    view: "table",
    title: "Use the same id twice",
    ask: "The id 1 belongs to ada. Now somebody called bob wants it, too.",
    setup: [],
    sql: "INSERT INTO users\nVALUES (1, 'bob', 'bob@x.dev', 5);",
    says: "Add a new row: id 1, the name bob, an email, and 5 points.",
    fails: true,
    guess: { options: ["Both have the id 1 now", "Bob replaces ada", "Postgres says no"], right: 2, why: "Duplicate key means: this id is already taken. Nothing was added, and ada is still there." },
    chips: [
      chip("give bob the id 6", "INSERT INTO users\nVALUES (6, 'bob', 'bob@x.dev', 5);", "The same row, but with an id that's still free."),
      chip("no id at all", "INSERT INTO users (name, email, score)\nVALUES ('eve', 'eve@x.dev', 5);", "Try to add a row without any id. Null is their word for: there's nothing here."),
      chip("the next free id", "INSERT INTO users\nSELECT max(id) + 1, 'eve', 'eve@x.dev', 5 FROM users;", "Take the biggest id, add one, and use that for eve."),
      chip("who is there?", "SELECT * FROM users;", "Show everything from users."),
    ],
  },
  where: {
    view: "table",
    title: "Pick your rows",
    ask: "Change what comes after WHERE, and see who comes back.",
    setup: [],
    sql: "SELECT * FROM users\nWHERE id = 3;",
    says: "Show me every column, but only for the row with the id 3.",
    chips: [
      chip("by name", "SELECT * FROM users\nWHERE name = 'ken';", "Only the rows where the name is exactly ken."),
      chip("more than 20", "SELECT * FROM users\nWHERE score > 20;", "Only the rows with a score above 20."),
      chip("two conditions", "SELECT * FROM users\nWHERE score > 10 AND name < 'g';", "AND means: both must be true. Name < 'g' means: before the letter g."),
      chip("one or the other", "SELECT * FROM users\nWHERE id = 1 OR id = 5;", "OR means: one of the two is enough."),
      chip("several ids", "SELECT * FROM users\nWHERE id IN (2, 3, 4);", "IN means: one of these."),
      chip("nobody", "SELECT * FROM users\nWHERE id = 99;", "Is there somebody with the id 99?"),
    ],
    after: "WHERE goes through the conditions, and only the rows that fit come back.",
  },
  list: {
    view: "table",
    title: "Which indexes are there?",
    ask: "Postgres keeps a list of all its indexes. In a table, of course.",
    setup: [],
    sql: "SELECT indexname FROM pg_indexes\nWHERE tablename = 'users';",
    says: "pg_indexes is a table that Postgres fills by itself. Show the names of all indexes that belong to users.",
    chips: [
      chip("how were they made?", "SELECT indexdef FROM pg_indexes\nWHERE tablename = 'users';", "Show the statement that builds each index."),
      chip("look into one", "SELECT ctid AS address, data AS id\nFROM bt_page_items('users_pkey', 1);", "Show every entry on page 1 of the index on id. Computers write numbers in bytes: 01 is one, 02 is two."),
      chip("make a new one", "CREATE INDEX users_name_idx ON users (name);\nSELECT indexname FROM pg_indexes WHERE tablename = 'users';", "Build a sorted list of all the names. Then show the list of indexes again."),
      chip("throw it away", "DROP INDEX IF EXISTS users_name_idx;\nSELECT indexname FROM pg_indexes WHERE tablename = 'users';", "Remove that index again. The table itself doesn't change."),
    ],
    after: "users_pkey is the index of the primary key. pkey is just short for that. Nobody had to ask for it.",
  },
};

export const signStops: Record<string, Stop> = {
  root: {
    view: "walk",
    title: "Walk down the tree",
    ask: "Take the last sign that is not bigger than your number.",
    setup: PEOPLE,
    sql: "",
    walk: 137042,
  },
  split: {
    view: "levels",
    title: "Fill the tree",
    ask: "350 rows still fit on one single page. Add more.",
    setup: GROW,
    sql: "INSERT INTO people\nSELECT max + g FROM (SELECT max(id) FROM people) AS m,\n  generate_series(1, 100) AS g;",
    says: "Add 100 new rows, with the next 100 numbers.",
    chips: [
      chip("100 more", "INSERT INTO people\nSELECT max + g FROM (SELECT max(id) FROM people) AS m,\n  generate_series(1, 100) AS g;", "Add 100 new rows, with the next 100 numbers."),
      chip("10,000 more", "INSERT INTO people\nSELECT max + g FROM (SELECT max(id) FROM people) AS m,\n  generate_series(1, 10000) AS g;", "Add 10,000 new rows."),
      chip("100,000 more", "INSERT INTO people\nSELECT max + g FROM (SELECT max(id) FROM people) AS m,\n  generate_series(1, 100000) AS g;", "Add 100,000 new rows."),
      chip("start again", "TRUNCATE people;\nINSERT INTO people SELECT g FROM generate_series(1, 350) AS g;", "Truncate throws away all rows at once. Then add the first 350 again."),
    ],
    after: "One page was full, so it split. Now there are leaves, and a root with signposts. Go on, until there's a third level.",
  },
};

export const findStops: Record<string, Stop> = {
  tree: {
    view: "tree",
    title: "Let Postgres walk",
    ask: "Any id from 1 to 200,000. Change the number, and go again.",
    setup: PEOPLE,
    sql: QUERIES.byId,
    says: BY_ID.says,
    chips: [
      chip("the first", "SELECT * FROM people WHERE id = 1;", "Find the person with the id 1."),
      chip("the middle", "SELECT * FROM people WHERE id = 100000;", "Find the person with the id 100000."),
      chip("the last", "SELECT * FROM people WHERE id = 200000;", "Find the person with the id 200000."),
      chip("one that isn't there", "SELECT * FROM people WHERE id = 200001;", "Nobody has this id. How does Postgres find that out?"),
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
      BY_ID,
      BY_NAME,
      chip("build an index on name", "CREATE INDEX people_name_idx ON people (name);", "Make a sorted list of all the names, with the address of every row."),
      chip("throw it away", "DROP INDEX IF EXISTS people_name_idx;", "Remove that index again."),
      chip("two names", "SELECT * FROM people\nWHERE name IN ('user7', 'user137042');", "Find both of them, in one query."),
    ],
  },
  grow: {
    view: "levels",
    title: "How high does it get?",
    ask: "This tree has 350 rows, and one single page.",
    setup: GROW,
    sql: "INSERT INTO people\nSELECT max + g FROM (SELECT max(id) FROM people) AS m,\n  generate_series(1, 1000) AS g;",
    says: "Add 1,000 new rows, with the next numbers.",
    chips: [
      chip("1,000 more", "INSERT INTO people\nSELECT max + g FROM (SELECT max(id) FROM people) AS m,\n  generate_series(1, 1000) AS g;", "Add 1,000 new rows, with the next numbers."),
      chip("100,000 more", "INSERT INTO people\nSELECT max + g FROM (SELECT max(id) FROM people) AS m,\n  generate_series(1, 100000) AS g;", "Add 100,000 new rows."),
      chip("delete half of them", "DELETE FROM people WHERE id % 2 = 0;\nVACUUM people;", "% gives the rest of a division. So this removes every even number. Then the cleaner comes. Does the tree get smaller?"),
      chip("build it again", "REINDEX TABLE people;", "Reindex throws the index away, and builds a fresh one."),
    ],
    after: "Keep going. How many rows does it take, until there's a third level?",
  },
  limits: {
    view: "plan",
    title: "Does the index help?",
    ask: "There's an index on name. The query asks for lower(name).",
    setup: [...PEOPLE, "CREATE INDEX people_name_idx ON people (name);"],
    sql: "SELECT * FROM people\nWHERE lower(name) = 'user7';",
    says: "Turn every name into small letters first. Then compare it with user7.",
    guess: { options: ["Yes, name has an index", "No, it reads everything"], right: 1, why: "The index is sorted by name, not by lower(name). So build one that is, and ask again." },
    chips: [
      chip("index on lower(name)", "CREATE INDEX people_lower_idx ON people (lower(name));\nANALYZE people;", "Build a sorted list of all the names in small letters. Then let Postgres look at the table, so it knows about it."),
      chip("ask again", "SELECT * FROM people\nWHERE lower(name) = 'user7';", "The same question as before."),
      chip("without lower", "SELECT * FROM people\nWHERE name = 'user7';", "This one fits the first index."),
      chip("the end of a name", "SELECT * FROM people\nWHERE name LIKE '%7042';", "Every name that ends with 7042. The list is sorted by the first letter. Does that help here?"),
    ],
  },
  play: {
    view: "table",
    title: "Look inside the index",
    ask: "bt is short for B-tree. The answers are the real bytes of the pages.",
    setup: PEOPLE,
    sql: "SELECT root, level FROM bt_metap('people_pkey');",
    says: "The first page of every index is a note about itself: which page is the root, and how many levels are below it.",
    chips: [
      chip("the signs on the root", "SELECT ctid AS go_to, data AS from_number\nFROM bt_page_items('people_pkey', 412);", "Show every entry on page 412, the root. (3,0) means: go to page 3. The number is written in bytes, the smallest part first: 77 97 01 is 104,311. The first sign has no number. It means: from the start."),
      chip("the signs below", "SELECT ctid AS go_to, data AS from_number\nFROM bt_page_items('people_pkey', 411) LIMIT 8;", "The first 8 of 262 signposts on page 411."),
      chip("one leaf", "SELECT ctid AS address, data AS id\nFROM bt_page_items('people_pkey', 376) LIMIT 8;", "A leaf. Here, the address isn't a page of the index. It's the row in the table. The very first line is an exception: it shows where the next leaf begins."),
      chip("neighbours", "SELECT blkno AS page, type, live_items AS entries,\n  btpo_prev AS left_page, btpo_next AS right_page\nFROM bt_page_stats('people_pkey', 376);", "Every leaf also knows the leaf on its left, and the one on its right. That's handy, if you want many numbers in a row. l stands for leaf."),
      chip("how big?", "SELECT pg_size_pretty(pg_relation_size('people')) AS the_table,\n  pg_size_pretty(pg_relation_size('people_pkey')) AS the_index;", "Compare the size of the table with the size of its index."),
      chip("from 5 to 9", "SELECT * FROM people\nWHERE id BETWEEN 5 AND 9;", "Go down the tree once, to number 5. Then just walk to the right, until 9."),
    ],
    after: "Everything in the film is really there. You've just read it yourself.",
  },
};

// ---------------------------------------------------------------- how it works inside

const TOTAL = "SELECT sum(score) AS all_points FROM users;";
const MY_NUMBER = "SELECT pg_current_xact_id() AS my_number;";
export const packageStops: Record<string, Stop> = {
  commit: {
    view: "table",
    title: "Two changes, one package",
    ask: "ada has 10 points, grace has 20. Grace gives 5 of them to ada.",
    setup: [],
    sql: "BEGIN;\nUPDATE users SET score = score - 5 WHERE name = 'grace';\nUPDATE users SET score = score + 5 WHERE name = 'ada';\nCOMMIT;\nSELECT name, score FROM users ORDER BY id;",
    says: "Open a package. Take 5 points away from grace. Give 5 points to ada. Close it, and keep it. Then show everybody.",
    chips: [
      chip("give 5 points", "BEGIN;\nUPDATE users SET score = score - 5 WHERE name = 'grace';\nUPDATE users SET score = score + 5 WHERE name = 'ada';\nCOMMIT;\nSELECT name, score FROM users ORDER BY id;", "Open a package. Take 5 points away from grace. Give 5 points to ada. Close it, and keep it. Then show everybody."),
      chip("with a mistake", "BEGIN;\nUPDATE users SET score = score - 5 WHERE name = 'grace';\nUPDATE users SET score = score / 0 WHERE name = 'ada';\nCOMMIT;", "The second change divides by zero. That's an error. What happens to the first one?"),
      chip("who has what?", "SELECT name, score FROM users ORDER BY id;", "Show all names and scores."),
      chip("all the points", TOTAL, "Add up the points of everybody. This number must never change."),
    ],
    after: "Both changes, or none. Now run the one with a mistake, and look who has what.",
  },
  rollback: {
    view: "table",
    title: "Delete everybody",
    ask: "The package deletes all rows. Then it says rollback.",
    setup: [],
    sql: "BEGIN;\nDELETE FROM users;\nROLLBACK;\nSELECT name FROM users;",
    says: "Open a package. Delete all rows of users. Then forget all of it. And show who is left.",
    guess: { options: ["Nobody", "All five", "Only ada"], right: 1, why: "Rollback means: forget it. The delete never counted." },
    chips: [
      chip("look before you undo", "BEGIN;\nDELETE FROM users;\nSELECT count(*) AS inside_the_package FROM users;", "Delete everybody, and count, while the package is still open. You see your own change. Afterwards, this page rolls it back for you."),
      chip("count now", "SELECT count(*) FROM users;", "Count the rows."),
      chip("go back only a little", "BEGIN;\nUPDATE users SET score = 99 WHERE id = 1;\nSAVEPOINT here;\nDELETE FROM users;\nROLLBACK TO here;\nCOMMIT;\nSELECT name, score FROM users ORDER BY id;", "A savepoint is a bookmark inside the package. Rollback to here means: forget only what came after it."),
      chip("even a table", "BEGIN;\nDROP TABLE users;\nROLLBACK;\nSELECT count(*) AS still_there FROM users;", "Drop table throws the whole table away. In Postgres, you can undo even that. Many other databases can't."),
    ],
  },
  number: {
    view: "table",
    title: "Ask for your number",
    ask: "Run it two or three times.",
    setup: [],
    sql: MY_NUMBER,
    says: "Which number does my transaction have? xact is short for transaction.",
    chips: [
      chip("my number", MY_NUMBER, "Which number does my transaction have? xact is short for transaction."),
      chip("twice in one package", "DROP TABLE IF EXISTS two;\nBEGIN;\nCREATE TEMP TABLE two AS SELECT 'first' AS asked, pg_current_xact_id() AS my_number;\nINSERT INTO two SELECT 'second', pg_current_xact_id();\nCOMMIT;\nSELECT * FROM two;", "Ask twice, inside the same package, and write both answers down in a small table. Are they the same?"),
      chip("only if I need one", "SELECT coalesce(pg_current_xact_id_if_assigned()::text, 'none') AS my_number;", "Do I already have a number? A package that only reads doesn't get one."),
      chip("who wrote ada?", "SELECT xmin AS written_by, name FROM users;", "xmin is a hidden column. It holds the number of the package that wrote this row."),
      chip("change ada, look again", "UPDATE users SET score = score + 1 WHERE name = 'ada';\nSELECT xmin AS written_by, name FROM users;", "Change one row. Then look who wrote what."),
    ],
    after: "Every time you ask, it's one more. Each run was a package of its own.",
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
      ONE_MORE,
      DELETE_GRACE,
      chip("update, then undo", "BEGIN;\nUPDATE users SET score = 0 WHERE id = 3;\nROLLBACK;", "Open a package, set the score of edsger to 0, and forget it again. Is the page really as before?"),
      chip("change nothing", "UPDATE users SET score = score\nWHERE id = 4;", "Set the score of barbara to what it already is. Does Postgres notice that nothing changes?"),
      chip("everybody", "UPDATE users SET score = score + 1;", "Without WHERE, it's every row."),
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
    says: NEW_EMAIL.says,
    guess: { options: ["None", "Only the one on email", "Both"], right: 2, why: "The new copy has a new address, so both indexes need it. Even the one on id, and id didn't change." },
    chips: [ONE_MORE, chip("another email", "UPDATE users SET email = 'zed@x.dev'\nWHERE id = 5;", "Write a new email into the row of ken."), ADD_LINUS],
    link: { href: "#lab/indexed-update", label: "See every byte in the lab" },
  },
  clean: {
    view: "page",
    title: "Clean it up",
    ask: "Two dead rows. Watch slot 1 and slot 2.",
    setup: [STEPS.hot, STEPS.email],
    sql: STEPS.vacuum,
    chips: [CLEAN_USERS, ADD_LINUS, ONE_MORE, DELETE_GRACE],
    after: "Now add linus. Guess which slot it gets.",
    link: { href: "#lab/vacuum", label: "See every byte in the lab" },
  },
  play: {
    view: "page",
    title: "Play with it",
    ask: "Change something, and watch the page.",
    setup: [],
    sql: "UPDATE users SET name = 'ada l.'\nWHERE id = 1;",
    says: "Write a longer name into the row of ada.",
    chips: [
      chip("three in a row", "UPDATE users SET score = 1 WHERE id = 1;\nUPDATE users SET score = 2 WHERE id = 1;\nUPDATE users SET score = 3 WHERE id = 1;", "Three updates, one after the other. Follow the arrows from copy to copy."),
      DELETE_GRACE,
      chip("bring grace back", "INSERT INTO users\nVALUES (2, 'grace', 'grace@hopper.dev', 20);", "Add grace again, with the same id. Does the row get its old slot back?"),
      chip("lock ken", "BEGIN;\nSELECT * FROM users WHERE id = 5 FOR UPDATE;\nCOMMIT;", "Read ken, and lock the row for a moment. Look at xmax. There's a lesson about that, too."),
      CLEAN_USERS,
      chip("pack it tight", "VACUUM FULL users;", "Write the whole table again, without gaps. All rows get new addresses."),
    ],
    after: "Nothing here is a drawing that somebody made up. It's read from the page, after every command.",
    link: { href: "#lab", label: "See every byte in the lab" },
  },
};

export const walStops: Record<string, Stop> = {
  note: {
    view: "wal",
    title: "Read the real notes",
    ask: "Add one row to a table with two indexes. How many notes will Postgres write?",
    setup: WARM,
    sql: STEPS.insert,
    says: ADD_LINUS.says,
    guess: { options: ["One", "Two", "Four"], right: 2, why: "One for the row, one for each index, and one that says: saved." },
    chips: [ONE_MORE, DELETE_GRACE, NEW_EMAIL, JUST_READ],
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
      { ...ONE_MORE, label: "update" },
      chip("checkpoint", "CHECKPOINT;", "Write all changed pages to the disk, right now."),
      chip("delete one", "DELETE FROM users\nWHERE id = 150;", "Remove one row. Is that cheaper than an update?"),
    ],
    after: "Keep going: update, checkpoint, update.",
    link: { href: "#lab/checkpoint", label: "See every byte in the lab" },
  },
  play: {
    view: "wal",
    title: "Read more notes",
    ask: "Which one writes the most?",
    setup: WARM,
    sql: "UPDATE users SET score = score + 1\nWHERE id <= 3;",
    says: "One more point for the first three people.",
    chips: [
      NEW_EMAIL,
      chip("say rollback", "BEGIN;\nDELETE FROM users WHERE id = 4;\nROLLBACK;", "Delete barbara, and forget it again. Is there a note anyway?"),
      chip("only a lock", "BEGIN;\nSELECT * FROM users WHERE id = 5 FOR UPDATE;\nCOMMIT;", "Lock the row of ken, and change nothing. Even that leaves a note."),
      CLEAN_USERS,
      JUST_READ,
    ],
    after: "Every change leaves a note. Reading leaves none.",
  },
};

const COUNT_CITY = "SELECT count(*) FROM people WHERE city = 7;";
const DIRTY = "SELECT count(*) AS dirty_pages\nFROM pg_buffercache WHERE isdirty;";
const COUNTERS = "SELECT usagecount AS counter, count(*) AS pages\nFROM pg_buffercache WHERE relfilenode IS NOT NULL\nGROUP BY 1 ORDER BY 1;";
const ON_DESK = "SELECT c.relname AS name, count(*) AS pages\nFROM pg_buffercache b JOIN pg_class c\n  ON b.relfilenode = pg_relation_filenode(c.oid)\nGROUP BY 1 ORDER BY 2 DESC LIMIT 6;";
const COUNT_DIRTY = chip("count", DIRTY, "pg_buffercache has one row for every spot on the desk. Count the ones that are dirty.");
const CHECKPOINT_NOW = chip("checkpoint", "CHECKPOINT;", "Write all changed pages to the disk, right now.");
export const memoryStops: Record<string, Stop> = {
  desk: {
    view: "plan",
    title: "Run it twice",
    ask: "The desk is empty now. Run the query, and look at the bar. Then run it again.",
    setup: [...PEOPLE, CACHE, "SELECT pg_buffercache_evict_relation('people');"],
    sql: COUNT_CITY,
    chips: [
      chip("run it", COUNT_CITY, "How many people live in city 7? There's no index on city, so it has to read every page."),
      chip("clear the desk", "DO $$ BEGIN\n  PERFORM pg_buffercache_evict_relation('people');\nEND $$;", "Throw every page of the table people off the desk. Evict means: throw out. The words around it say: do it, and don't show me an answer."),
      { ...BY_ID, label: "only one person" },
    ],
    after: "Orange came from outside. Without orange, everything was already on the desk.",
  },
  full: {
    view: "table",
    title: "Read the counters",
    ask: "How often was each page used lately? It never goes higher than 5.",
    setup: [...PEOPLE, CACHE, COUNT_CITY],
    sql: COUNTERS,
    chips: [
      chip("the counters", COUNTERS, "Take all the pages on the desk, and count how many have a counter of 1, of 2, and so on."),
      chip("what's on the desk?", ON_DESK, "Which tables and indexes do the pages on the desk belong to? pg_class is the list of all tables and indexes."),
      chip("use people once more", COUNT_CITY, "Read the whole table people once. That touches all of its pages."),
      chip("empty spots", "SELECT count(*) AS empty_spots\nFROM pg_buffercache WHERE relfilenode IS NULL;", "How many spots on the desk are still free? IS NULL means: there's nothing in it."),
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
      COUNT_DIRTY,
      chip("change 5,000 rows", "UPDATE people SET city = 1 WHERE id <= 5000;", "Move the first 5,000 people to city 1."),
      CHECKPOINT_NOW,
      chip("whose pages?", "SELECT c.relname AS name, count(*) AS dirty_pages\nFROM pg_buffercache b JOIN pg_class c\n  ON b.relfilenode = pg_relation_filenode(c.oid)\nWHERE b.isdirty GROUP BY 1 ORDER BY 2 DESC LIMIT 6;", "Which tables and indexes do the dirty pages belong to?"),
    ],
    after: "Now change some rows and count. Then a checkpoint, and count again.",
  },
  play: {
    view: "table",
    title: "Look around on the desk",
    ask: "Every spot on the desk holds one page of 8 kilobytes.",
    setup: [...PEOPLE, CACHE, COUNT_CITY, "CHECKPOINT;"],
    sql: "SELECT name, setting, unit FROM pg_settings\nWHERE name = 'shared_buffers';",
    says: "How many spots does the desk have? pg_settings is the list of all settings.",
    chips: [
      chip("in megabytes", "SELECT pg_size_pretty(count(*) * 8192) AS size_of_the_desk\nFROM pg_buffercache;", "Count all the spots, times 8,192 bytes."),
      chip("what's on it?", ON_DESK, "Which tables and indexes do the pages on the desk belong to?"),
      chip("how much of people?", "SELECT count(*) AS on_the_desk,\n  pg_relation_size('people') / 8192 AS all_pages\nFROM pg_buffercache\nWHERE relfilenode = pg_relation_filenode('people') AND relforknumber = 0;", "How many pages of the table people are on the desk, and how many are there in all? The last condition leaves out two small helper files that every table has."),
      chip("hits so far", "SELECT relname AS name, heap_blks_hit AS from_the_desk,\n  heap_blks_read AS from_outside\nFROM pg_statio_user_tables;", "Postgres counts this for every table. blks is short for blocks. A block is a page."),
      chip("change one row", "UPDATE people SET city = 0 WHERE id = 1;\nSELECT count(*) AS dirty_pages FROM pg_buffercache WHERE isdirty;", "Change one single row. How many pages are dirty now?"),
      CHECKPOINT_NOW,
    ],
    after: "On a real server, these are the first questions when something is slow.",
  },
};

// ---------------------------------------------------------------- many people at once

export const teamStops: Record<string, Stop> = {
  worker: {
    view: "duo",
    title: "Two calls, two workers",
    ask: "Two connections ask the same question: which worker do I have?",
    setup: [],
    sql: "",
    duo: { steps: duo.call, names: PAIR },
    guess: { before: 2, options: ["A new number", "The same number as before"], right: 1, why: "It's still the same call. So it's still the same worker." },
    after: "pid is short for process id: the number of a running program. Each connection keeps its worker, until it hangs up.",
  },
  helpers: {
    view: "duo",
    title: "The whole team",
    ask: "pg_stat_activity is a list of everybody who works in this server right now.",
    setup: [],
    sql: "",
    duo: { steps: duo.team, names: PAIR },
    after: "The client backends are you and somebody else. All the others are helpers. The logical replication launcher is one that you'll meet in the last lesson.",
  },
};

const LOCK_ADA = "BEGIN;\nSELECT * FROM users WHERE id = 1 FOR UPDATE;\nCOMMIT;";
const MY_LOCKS = "FROM pg_locks WHERE relation = 'users'::regclass;";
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
    sql: LOCK_ADA,
    chips: [
      chip("lock ada", LOCK_ADA, "Open a package. Read ada, and lock the row. Then close the package."),
      chip("lock everybody", "BEGIN;\nSELECT * FROM users FOR UPDATE;\nCOMMIT;", "Read all rows, and lock every one of them."),
      chip("share ken", "BEGIN;\nSELECT * FROM users WHERE id = 5 FOR SHARE;\nCOMMIT;", "A softer lock: others can share it with you, but nobody can change the row."),
      { ...ONE_MORE, label: "change ada" },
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
  play: {
    view: "table",
    title: "Look for locks",
    ask: "Each of these opens a package, does something, and lists the locks on the table.",
    setup: [],
    sql: `BEGIN;\nSELECT * FROM users;\nSELECT mode ${MY_LOCKS}`,
    says: "Just read the table. Then show which locks it has. Even reading takes a small one: it says, please don't throw this table away while I'm reading.",
    chips: [
      chip("change a row", `BEGIN;\nUPDATE users SET score = 0 WHERE id = 1;\nSELECT mode ${MY_LOCKS}`, "Change one row. The table gets a lock that says: rows are being changed here. Others can still read and write."),
      chip("add a column", `BEGIN;\nALTER TABLE users ADD COLUMN age int;\nSELECT mode ${MY_LOCKS}`, "Add a column. That takes the strongest lock: AccessExclusiveLock. Nobody else can even read, until you're done."),
      chip("lock it all", `BEGIN;\nLOCK TABLE users;\nSELECT mode ${MY_LOCKS}`, "Take the strongest lock by hand."),
      chip("don't wait", "BEGIN;\nSELECT * FROM users WHERE id = 1 FOR UPDATE NOWAIT;", "Lock ada, but if somebody else has the lock, don't wait. Give me an error."),
      chip("skip the locked ones", "BEGIN;\nSELECT * FROM users FOR UPDATE SKIP LOCKED LIMIT 1;", "Give me one row that nobody has locked. That's how people build a queue of jobs with Postgres."),
      chip("how long do I wait?", "SELECT name, setting, unit FROM pg_settings\nWHERE name IN ('lock_timeout', 'deadlock_timeout',\n  'idle_in_transaction_session_timeout');", "Three settings about waiting. ms means milliseconds. 0 means: no limit, wait forever."),
    ],
    after: "After each run, this page rolls everything back. So the locks are gone again.",
  },
};

const PHOTO = "SELECT pg_current_snapshot() AS photo;";
export const snapshotStops: Record<string, Stop> = {
  photo: {
    view: "table",
    title: "Take a photo",
    ask: "This is all that Postgres writes down.",
    setup: [],
    sql: PHOTO,
    chips: [
      chip("a photo", PHOTO, "Show the snapshot of this query."),
      chip("with a change of my own", "BEGIN;\nUPDATE users SET score = 11 WHERE id = 1;\nSELECT pg_current_xact_id() AS me, pg_current_snapshot() AS photo;", "Change something, but don't commit. Then show my own number, and the photo."),
      chip("two photos", "SELECT pg_current_snapshot() AS photo, pg_current_xact_id() AS me;", "Take a number, and a photo. Run it twice, and compare."),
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
  play: {
    view: "table",
    title: "Which mode are you in?",
    ask: "You can choose the mode for each transaction.",
    setup: [],
    sql: "SELECT current_setting('transaction_isolation') AS mode;",
    says: "Which isolation level do I have, if I don't ask for anything?",
    chips: [
      chip("ask for repeatable read", "BEGIN ISOLATION LEVEL REPEATABLE READ;\nSELECT current_setting('transaction_isolation') AS mode;", "Open a package that keeps one photo until the end."),
      chip("ask for serializable", "BEGIN ISOLATION LEVEL SERIALIZABLE;\nSELECT current_setting('transaction_isolation') AS mode;", "Open a package in the strictest mode."),
      chip("read the photo", "SELECT pg_snapshot_xmin(s) AS finished_before,\n  pg_snapshot_xmax(s) AS nothing_from_here\nFROM pg_current_snapshot() AS s;", "Take the photo apart. Everything before the first number is finished. From the second number on, nothing counts yet."),
      chip("the hidden numbers", "UPDATE users SET score = score + 1 WHERE id = 1;\nSELECT xmin, xmax, name, score FROM users;", "Change ada. Then look at the hidden numbers, that the photo is compared with."),
      chip("did it commit?", "SELECT name, xmin, pg_xact_status(xmin::text::xid8) AS writer\nFROM users;", "For every row: is the transaction that wrote it committed, aborted, or still in progress?"),
    ],
    after: "A photo is only a few numbers. And with them, Postgres knows which copies you can see.",
  },
};

const DEAD = "SELECT n_live_tup AS alive, n_dead_tup AS dead\nFROM pg_stat_user_tables WHERE relname = 'people';";
export const bloatStops: Record<string, Stop> = {
  size: {
    view: "size",
    title: "Make it grow",
    ask: "100,000 rows on about 640 pages. Update all of them.",
    setup: CROWD,
    sql: "UPDATE people SET city = city + 1;",
    chips: [
      chip("update all", "UPDATE people SET city = city + 1;", "Move everybody to the next city. Every row gets a new copy."),
      chip("VACUUM", "VACUUM people;", "Send the cleaner."),
      chip("VACUUM FULL", "VACUUM FULL people;", "Write the whole table again, without gaps. Nobody can use it until it's done."),
      chip("delete the end", "DELETE FROM people WHERE id > 50000;\nVACUUM people;", "Remove the last half of the rows, and clean. These pages are at the end of the file. Watch the size."),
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
      chip("with 20 percent", "SELECT size, 50 + size / 5 AS starts_at\nFROM (VALUES (1000), (1000000), (100000000)) AS t (size);", "Take three sizes of a table. For each, calculate 50, plus a fifth of it."),
      chip("with 1 percent", "SELECT size, 50 + size / 100 AS starts_at\nFROM (VALUES (1000), (1000000), (100000000)) AS t (size);", "The same, but with a hundredth."),
      chip("the real settings", "SELECT name, setting FROM pg_settings\nWHERE name LIKE 'autovacuum_vacuum%' ORDER BY 1 LIMIT 8;", "Show the settings of the helper. The threshold is the 50. The scale factor is the 20 percent."),
      chip("one table only", "ALTER TABLE users SET (autovacuum_vacuum_scale_factor = 0.01);\nSELECT relname AS name, reloptions AS settings\nFROM pg_class WHERE relname = 'users';", "Tell the helper to come at 1 percent, but only for this table. Then show the settings of the table."),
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
  play: {
    view: "table",
    title: "Count the dead",
    ask: "Make a mess, count it, clean it, and count again.",
    setup: CROWD,
    sql: DEAD,
    says: "Postgres keeps a counter for every table. stat is short for statistics, tup is short for tuple: one copy of a row.",
    chips: [
      chip("make a mess", `UPDATE people SET city = 0 WHERE id <= 30000;\nSELECT pg_stat_force_next_flush();\n${DEAD}`, "Change 30,000 rows. The line in the middle says: please update your counters right now. Then count."),
      chip("clean it", `VACUUM people;\nSELECT pg_stat_force_next_flush();\n${DEAD}`, "Send the cleaner, and count again."),
      chip("when was it here?", "SELECT relname AS name, last_vacuum::time(0) AS by_hand,\n  last_autovacuum::time(0) AS by_the_helper\nFROM pg_stat_user_tables;", "When was each table cleaned last? Null means: never."),
      chip("the free space", "SELECT count(*) AS pages, sum(upper - lower) / 1024 AS free_kilobytes\nFROM generate_series(0, pg_relation_size('people') / 8192 - 1) AS p,\n  page_header(get_raw_page('people', p::int));", "Go through all pages, and add up the free space on each of them."),
      chip("the oldest photo", "SELECT pid, state, age(backend_xmin) AS photo_age\nFROM pg_stat_activity WHERE backend_xmin IS NOT NULL;", "Who holds a photo right now, and how old is it? On a real server, this finds the forgotten transaction."),
    ],
    after: "The last one is worth writing down. It answers: why doesn't VACUUM clean anything?",
  },
};

// ---------------------------------------------------------------- really ahead

const EX_NAME = "EXPLAIN SELECT * FROM people\nWHERE name = 'user137042';";
const EX_ID = "EXPLAIN SELECT * FROM people\nWHERE id = 137042;";
export const explainStops: Record<string, Stop> = {
  scan: {
    view: "explain",
    title: "Find the word scan",
    ask: "There's an index on id, but none on name.",
    setup: PEOPLE,
    sql: EX_ID,
    says: "Don't run the query. Only show how you would find the person with the id 137042.",
    chips: [
      chip("by id", EX_ID, "How would you find the person with this id?"),
      chip("by name", EX_NAME, "How would you find the person with this name?"),
      chip("everybody", "EXPLAIN SELECT * FROM people;", "How would you get all 200,000 people?"),
      chip("the first 10", "EXPLAIN SELECT * FROM people ORDER BY id LIMIT 10;", "How would you get the ten smallest ids? LIMIT 10 means: stop after ten rows."),
      chip("only the id", "EXPLAIN SELECT id FROM people WHERE id < 100;", "If you only want ids, everything is already in the index."),
    ],
    after: "The gray line is what Postgres says. Under it, you find what it means.",
  },
  real: {
    view: "explain",
    title: "Guess and truth",
    ask: "Now with the word ANALYZE. So the query really runs.",
    setup: PEOPLE,
    sql: "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM people WHERE name = 'user137042';",
    says: "Run the query, and show what really happened. BUFFERS means: count the pages, too.",
    chips: [
      chip("by id", "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM people WHERE id = 137042;", "The same person, but by id. Compare the pages, and the time."),
      chip("one city", "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM people WHERE city = 7;", "Everybody who lives in city 7. How good is the guess?"),
      chip("a bad guess", "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM people WHERE city = 7 AND country = 0;", "City 7 and country 0. Compare the guess with the truth."),
      chip("sort them", "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM people ORDER BY name LIMIT 5;", "The first five names. For that, it has to look at all of them. Read the steps from the bottom to the top."),
      chip("a safe delete", "BEGIN;\nEXPLAIN ANALYZE DELETE FROM people WHERE id < 100;", "This really deletes. But only inside of a package, and this page rolls it back afterwards."),
    ],
    after: "First, compare the guess with the truth. Then, look at the pages. That's how people who know Postgres read a plan.",
  },
};

export const planStops: Record<string, Stop> = {
  choice: {
    view: "plan",
    title: "Read, or jump?",
    ask: "id has an index. You ask for 90 percent of the table.",
    setup: PEOPLE,
    sql: QUERIES.most,
    says: "Everybody with an id below 180000.",
    guess: { options: ["It uses the index", "It reads the whole table"], right: 1, why: "Reading everything once is cheaper than all those jumps. Ask for less, and watch it change its mind." },
    chips: [
      chip("half of it", "SELECT * FROM people WHERE id < 100000;", "Everybody with an id below 100000. In this table, these rows lie right next to each other. So the jumps are very short, and the index is still a good idea."),
      chip("a tenth", "SELECT * FROM people WHERE id < 20000;", "Everybody with an id below 20000."),
      chip("a few", "SELECT * FROM people WHERE id < 1000;", "Everybody with an id below 1000."),
      { ...BY_ID, label: "one" },
      chip("forbid the reading", "SET enable_seqscan = off;\nSELECT * FROM people WHERE id < 180000;", "Tell the planner: don't read the whole table, if there's any other way. Only good for experiments. Compare the number of pages."),
    ],
  },
  wrong: {
    view: "plan",
    title: "Catch the mistake",
    ask: "City 7 and country 0. Postgres expects about 800 people.",
    setup: PEOPLE,
    sql: QUERIES.city,
    says: "Everybody who lives in city 7, and in country 0.",
    guess: { options: ["About 800, as expected", "4,000"], right: 1, why: "Five times more. The two columns belong together, but Postgres doesn't know it. Tell it, and ask again." },
    chips: [
      chip("tell it", "CREATE STATISTICS city_country (dependencies)\nON city, country FROM people;\nANALYZE people;", "Make a new note: city and country depend on each other. Then take a new sample."),
      chip("ask again", QUERIES.city, "The same question as before."),
      chip("only the city", "SELECT * FROM people\nWHERE city = 7;", "One column alone. Here, the guess is good."),
      chip("can't be", "SELECT * FROM people\nWHERE city = 7 AND country = 3;", "City 7 isn't in country 3. So nobody fits. What does Postgres expect?"),
    ],
  },
  play: {
    view: "table",
    title: "Read the planner's notes",
    ask: "This is what Postgres knows about the table people, before it plans anything.",
    setup: PEOPLE,
    sql: "SELECT attname AS column, n_distinct AS different_values\nFROM pg_stats WHERE tablename = 'people';",
    says: "pg_stats is where the notes from the sample are kept. attname is the name of a column. How many different values does it have? -1 means: every row has its own.",
    chips: [
      chip("the common ones", "SELECT most_common_vals::text::text[] AS country,\n  most_common_freqs::numeric(3,2)[] AS share\nFROM pg_stats WHERE tablename = 'people' AND attname = 'country';", "Which countries are the most common, and how many of all people live there? 0.20 means 20 percent."),
      chip("the size it believes", "SELECT relpages AS pages, reltuples AS rows\nFROM pg_class WHERE relname = 'people';", "How many pages and rows does the planner think the table has?"),
      chip("calculate the points", "SELECT relpages * 1.0 + reltuples * 0.01 + reltuples * 0.0025\n  AS points FROM pg_class WHERE relname = 'people';", "One point for every page, and a little for every row: a hundredth to take it, and a quarter of that to check it. It's exactly the 3,774 from the film."),
      chip("the prices", "SELECT name, setting AS points FROM pg_settings\nWHERE name IN ('seq_page_cost', 'random_page_cost', 'cpu_tuple_cost',\n  'cpu_index_tuple_cost', 'cpu_operator_cost')\nORDER BY setting::float DESC;", "What does each kind of work cost? random_page is a jump to a page. seq_page is the next page in order. The small ones are for each row."),
      chip("outdated notes", "INSERT INTO people SELECT g, 'new', 99, 9\n  FROM generate_series(300001, 350000) AS g;\nSELECT reltuples AS it_believes, (SELECT count(*) FROM people) AS truth\nFROM pg_class WHERE relname = 'people';", "Add 50,000 rows. Does the planner know about them? Run ANALYZE afterwards, and look again."),
      chip("ANALYZE", "ANALYZE people;\nSELECT reltuples AS it_believes, (SELECT count(*) FROM people) AS truth\nFROM pg_class WHERE relname = 'people';", "Take a new sample. Then compare again."),
    ],
    after: "If a plan looks strange, look here first. The planner is only as good as its notes.",
  },
};

const TWO = [...PEOPLE, ...ORDERS];
const FIVE = chip("5 people", QUERIES.five, "The names and orders of the first five people. ON says which rows belong together: the person in the order is the id of the person.");
const EVERYBODY = chip("everybody", QUERIES.everybody, "The names and orders of all people.");
export const joinStops: Record<string, Stop> = {
  loop: {
    view: "plan",
    title: "Five people",
    ask: "People on one side, their orders on the other.",
    setup: TWO,
    sql: QUERIES.five,
    chips: [
      FIVE,
      chip("50 people", QUERIES.five.replace("<= 5;", "<= 50;"), "The same for the first 50 people."),
      chip("50,000 people", QUERIES.five.replace("<= 5;", "<= 50000;"), "The same for 50,000 people. Is it still a loop?"),
    ],
    after: "Two index boxes under one loop: take a person, look up the orders, repeat.",
  },
  hash: {
    view: "plan",
    title: "Everybody",
    ask: "200,000 people, 100,000 orders. Which way?",
    setup: TWO,
    sql: QUERIES.everybody,
    guess: { options: ["The loop", "The hash join"], right: 1, why: "Both tables are read once, from start to end. No jumps at all." },
    chips: [
      EVERYBODY,
      { ...FIVE, label: "only 5" },
      chip("forbid the hash", `SET enable_hashjoin = off;\n${QUERIES.everybody}`, "Tell the planner: no hash join, please. Only for experiments. What does it take instead?"),
      chip("people without orders", "SELECT count(*) FROM people p\nLEFT JOIN orders o ON o.person = p.id\nWHERE o.id IS NULL;", "LEFT JOIN keeps everybody from the left table, even without a partner. Then count those who have none."),
    ],
  },
  merge: {
    view: "plan",
    title: "The first ten",
    ask: "Sorted by person, and only ten rows.",
    setup: TWO,
    sql: QUERIES.firstTen,
    chips: [
      chip("the first 10", QUERIES.firstTen, "Names and orders, sorted by the id of the person. Stop after ten."),
      chip("the first 1,000", QUERIES.firstTen.replace("LIMIT 10;", "LIMIT 1000;"), "The same, but stop after a thousand."),
      chip("the last 10", QUERIES.firstTen.replace("ORDER BY p.id", "ORDER BY p.id DESC"), "DESC means: from the end. You can walk along a sorted list in both directions."),
    ],
    after: "Two sorted lists, and it stopped after ten matches. Look how few rows it read.",
  },
  memory: {
    view: "plan",
    title: "Too little memory",
    ask: "The same join, with only 256 kilobytes for the hash table.",
    setup: TWO,
    sql: `SET work_mem = '256kB';\n${QUERIES.everybody}`,
    chips: [
      chip("256 kB", `SET work_mem = '256kB';\n${QUERIES.everybody}`, "Only 256 kilobytes for each sort and each hash table. Then join everybody."),
      chip("64 MB", `SET work_mem = '64MB';\n${QUERIES.everybody}`, "64 megabytes: 256 times more."),
      chip("4 MB", `SET work_mem = '4MB';\n${QUERIES.everybody}`, "4 megabytes. That's what you get, if you change nothing."),
    ],
    after: "Look into the box that builds the hash table: it had to be cut into parts.",
  },
  play: {
    view: "table",
    title: "Join it yourself",
    ask: "people has a name, a city and a country. orders has a person and a total.",
    setup: TWO,
    sql: "SELECT p.name, o.total\nFROM people p JOIN orders o ON o.person = p.id\nWHERE p.id < 10 ORDER BY p.id;",
    says: "p and o are short names for the two tables. Put them together where the order belongs to the person.",
    chips: [
      chip("which box?", "SELECT id, abs(hashint4(id)) AS hash, abs(hashint4(id)) % 8 AS box\nFROM generate_series(1, 8) AS id;", "Calculate the hash of the numbers 1 to 8. With 8 boxes, the rest of a division by 8 says which box. Run it twice: the same id always lands in the same box."),
      chip("the best customers", "SELECT p.name, sum(o.total) AS spent\nFROM people p JOIN orders o ON o.person = p.id\nGROUP BY p.id ORDER BY spent DESC LIMIT 5;", "Add up the orders of each person. Show the five with the most."),
      chip("everybody, even without", "SELECT p.name, o.total\nFROM people p LEFT JOIN orders o ON o.person = p.id\nWHERE p.id < 10 ORDER BY p.id;", "LEFT JOIN keeps everybody from the left table. If there's no order, you see null: nothing."),
      chip("by city", "SELECT p.city, count(*) AS orders, sum(o.total) AS spent\nFROM people p JOIN orders o ON o.person = p.id\nGROUP BY p.city ORDER BY spent DESC LIMIT 5;", "Put all orders of a city together. Show the five cities with the most."),
      chip("the memory for it", "SHOW work_mem;", "How much memory may one sort or one hash table use right now?"),
    ],
    after: "A join is only one sentence. How it's done, is up to the planner.",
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
      chip("how old?", AGES, "For every row: who wrote it, and how many numbers ago was that?"),
      chip("use up 1,000 numbers", "DO $$ BEGIN\n  FOR i IN 1..1000 LOOP\n    PERFORM pg_current_xact_id(); COMMIT;\n  END LOOP;\nEND $$;", "A small program: a thousand times, take a number, and commit. LOOP means: do it again and again."),
      chip("write ada again", `UPDATE users SET score = score + 1 WHERE id = 1;\n${AGES}`, "Change ada. The new copy is young again."),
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
      chip("freeze", "VACUUM (FREEZE) users;", "Send the cleaner, and tell it to freeze every row that it can."),
      { ...ONE_MORE, label: "one more point for ada" },
      ADD_LINUS,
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
    says: "datfrozenxid is the oldest number in a database that isn't frozen yet. How old is it, and how many steps are left until two billion?",
    chips: [
      chip("table by table", "SELECT relname AS name, age(relfrozenxid) AS age\nFROM pg_class WHERE relkind = 'r'\nORDER BY 2 DESC LIMIT 6;", "The same for every table. The oldest ones first. relkind = 'r' means: only normal tables."),
      chip("in percent", "SELECT datname AS name,\n  round(100.0 * age(datfrozenxid) / 2147483647, 6) AS percent_used\nFROM pg_database;", "How much of the way is already behind us?"),
    ],
    after: "This Postgres is only a few seconds old. On a real server, set an alarm for this.",
  },
  play: {
    view: "table",
    title: "Your own numbers",
    ask: "How far has your Postgres counted?",
    setup: [],
    sql: "SELECT pg_current_xact_id() AS the_next_number;",
    says: "Take a number. That's how far this Postgres has counted.",
    chips: [
      chip("freeze, then ask", "VACUUM (FREEZE) users;\nSELECT relname AS name, age(relfrozenxid) AS age\nFROM pg_class WHERE relname = 'users';", "Freeze every row of users. How old is the table now?"),
      chip("when does it come?", "SELECT name, setting FROM pg_settings\nWHERE name LIKE '%freeze%age' ORDER BY 1;", "At which age does the cleaner freeze rows? autovacuum_freeze_max_age is the 200 million from the film."),
      chip("is ada frozen?", "SELECT lp AS slot, (t_infomask & 768) = 768 AS frozen\nFROM heap_page_items(get_raw_page('users', 0));", "Every row has a few small marks, called flags. Two of them together mean: frozen. t stands for true, or yes. f stands for false, or no."),
      chip("days until the end", "SELECT round(2147483647 / 2000.0 / 86400, 1) AS days;", "Two billion numbers, with 2,000 changes per second. A day has 86,400 seconds."),
    ],
    after: "Freeze, ask, change something, ask again. The age always tells you how far you are from trouble.",
  },
};

const HERE = "SELECT pg_current_wal_lsn() AS place_in_the_notebook;";
export const copyStops: Record<string, Stop> = {
  stream: {
    view: "wal",
    title: "What travels?",
    ask: "Change something. Every note below would go to the standby.",
    setup: WARM,
    sql: DELETE_GRACE.sql,
    chips: [DELETE_GRACE, ADD_LINUS, ONE_MORE, NEW_EMAIL, JUST_READ],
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
  play: {
    view: "table",
    title: "Follow the notebook",
    ask: "How many bytes have been written into the notebook so far?",
    setup: [],
    sql: HERE,
    says: "Where in the notebook are we right now? lsn is short for log sequence number: the address of a place in the notebook.",
    chips: [
      chip("where are we?", HERE, "Where in the notebook are we right now? lsn is short for log sequence number."),
      chip("write something", `UPDATE users SET score = score + 1;\n${HERE}`, "Change all five rows. Then ask for the place again. The number is bigger now."),
      chip("measure it", "DROP TABLE IF EXISTS mark;\nCREATE TEMP TABLE mark AS SELECT pg_current_wal_lsn() AS place;\nUPDATE users SET score = score + 1;\nSELECT pg_current_wal_lsn() - place AS bytes_written FROM mark;", "Remember the place. Change all rows. Then calculate how many bytes came in between. The same calculation tells you how late a standby is."),
      chip("which file?", "SELECT pg_walfile_name(pg_current_wal_lsn()) AS file;", "The notebook is cut into files, too. In which one are we writing?"),
      chip("how detailed?", "SHOW wal_level;", "How much detail goes into the notes? replica is enough for a standby. logical is needed, to translate them back into rows."),
      chip("any bookmarks?", "SELECT count(*) AS replication_slots FROM pg_replication_slots;", "How many replication slots are there? On a real server, check this once in a while. A forgotten one fills the disk."),
    ],
    after: "And that's the whole trick of replication: two servers, that compare this one number.",
  },
};
