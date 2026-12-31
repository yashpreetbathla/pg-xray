/** The statements the films show and the viewer runs. studio/facts.mjs records them too. */
export const STEPS = {
  insert: "INSERT INTO users\nVALUES (6, 'linus', 'linus@torvalds.dev', 60);",
  hot: "UPDATE users SET score = score + 1\nWHERE id = 1;",
  email: "UPDATE users SET email = 'grace@navy.mil'\nWHERE id = 2;",
  vacuum: "VACUUM users;",
};

/** Touch every page once, so the notes that follow are plain ones without page copies. */
export const WARM = ["BEGIN; INSERT INTO users VALUES (9, 'x', 'x@x.dev', 0); ROLLBACK;", "VACUUM users;"];

/** A nearly full page: copying it is expensive, which is the point. */
export const BIG = [
  "INSERT INTO users SELECT g, 'user' || g, 'user' || g || '@x.dev', g FROM generate_series(100, 199) AS g; CHECKPOINT;",
  "UPDATE users SET score = score + 1 WHERE id = 1;",
  "UPDATE users SET score = score + 1 WHERE id = 1;",
];

/** 200,000 people: big enough for a real three-level B-tree and for plans that matter. */
export const PEOPLE = [
  "DROP TABLE IF EXISTS people, orders;",
  "CREATE TABLE people (id int PRIMARY KEY, name text NOT NULL, city int NOT NULL, country int NOT NULL) WITH (autovacuum_enabled = false); INSERT INTO people SELECT g, 'user' || g, g % 50, (g % 50) / 10 FROM generate_series(1, 200000) AS g;",
  "VACUUM ANALYZE people;",
];
export const ORDERS = [
  "CREATE TABLE orders (id int PRIMARY KEY, person int NOT NULL, total int NOT NULL) WITH (autovacuum_enabled = false); INSERT INTO orders SELECT g, 1 + (g * 7919::bigint) % 200000, g % 100 FROM generate_series(1, 100000) AS g; CREATE INDEX orders_person_idx ON orders (person);",
  "VACUUM ANALYZE orders;",
];
/** A tree that starts with one page, so the viewer can make it split. */
export const GROW = [
  "DROP TABLE IF EXISTS people, orders;",
  "CREATE TABLE people (id int PRIMARY KEY) WITH (autovacuum_enabled = false); INSERT INTO people SELECT g FROM generate_series(1, 350) AS g;",
];
/** Half as many, because this one gets rewritten again and again. */
export const CROWD = [
  "DROP TABLE IF EXISTS people, orders;",
  "CREATE TABLE people (id int PRIMARY KEY, name text NOT NULL, city int NOT NULL) WITH (autovacuum_enabled = false); INSERT INTO people SELECT g, 'user' || g, g % 50 FROM generate_series(1, 100000) AS g;",
  "SELECT pg_stat_force_next_flush();",
  "VACUUM ANALYZE people;",
];

export const QUERIES = {
  byId: "SELECT * FROM people WHERE id = 137042;",
  byName: "SELECT * FROM people\nWHERE name = 'user137042';",
  most: "SELECT * FROM people WHERE id < 180000;",
  city: "SELECT * FROM people\nWHERE city = 7 AND country = 0;",
  five: "SELECT p.name, o.total\nFROM people p JOIN orders o ON o.person = p.id\nWHERE p.id <= 5;",
  everybody: "SELECT p.name, o.total\nFROM people p JOIN orders o ON o.person = p.id;",
  firstTen: "SELECT p.name, o.total\nFROM people p JOIN orders o ON o.person = p.id\nORDER BY p.id LIMIT 10;",
};
