import type { Preset } from "./types.js";

export const PRESETS: Preset[] = [
  {
    id: "insert",
    label: "Insert a row",
    sql: "INSERT INTO users (id, name, email, score)\nVALUES (6, 'linus', 'linus@torvalds.dev', 60);",
    teaches: "new tuple + line pointer, xmin, one entry per index",
  },
  {
    id: "hot-update",
    label: "HOT update",
    sql: "UPDATE users SET score = score + 1 WHERE id = 1;",
    teaches: "non-indexed column → same page, zero index writes",
  },
  {
    id: "indexed-update",
    label: "Update an indexed column",
    sql: "UPDATE users SET email = 'grace@navy.mil' WHERE id = 2;",
    teaches: "not HOT: new version + new entries in every index",
  },
  {
    id: "delete",
    label: "Delete a row",
    sql: "DELETE FROM users WHERE id = 3;",
    teaches: "only stamps xmax — bytes stay until VACUUM",
  },
  {
    id: "rollback",
    label: "Update, then roll back",
    sql: "BEGIN;\nUPDATE users SET name = 'nobody' WHERE id = 4;\nROLLBACK;",
    teaches: "aborted xid: the new version is dead on arrival",
  },
  {
    id: "select",
    label: "Plain SELECT",
    sql: "SELECT * FROM users;",
    teaches: "reads can write WAL: hint bits (+ FPI after checkpoint)",
  },
  {
    id: "vacuum",
    label: "VACUUM",
    sql: "VACUUM users;",
    teaches: "prunes dead tuples, cleans indexes, sets VM bits",
  },
  {
    id: "freeze",
    label: "VACUUM (FREEZE)",
    sql: "VACUUM (FREEZE) users;",
    teaches: "freezes xmin so tuples outlive xid wraparound",
  },
  {
    id: "checkpoint",
    label: "CHECKPOINT",
    sql: "CHECKPOINT;",
    teaches: "next change to each page logs a full-page image",
  },
  {
    id: "bulk",
    label: "Insert 100 rows",
    sql: "INSERT INTO users\nSELECT g, 'user' || g, 'user' || g || '@x.dev', g\nFROM generate_series(100, 199) AS g;",
    teaches: "fill the page, spill onto page 1",
  },
  {
    id: "update-all",
    label: "Update every row",
    sql: "UPDATE users SET score = score + 1;",
    teaches: "watch HOT fail once the page runs out of room",
  },
  {
    id: "truncate-like",
    label: "Delete everything",
    sql: "DELETE FROM users;",
    teaches: "every tuple dead; the table doesn't shrink",
  },
];
