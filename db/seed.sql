-- PG X-Ray playground. Re-run any time: scripts/db.sh seed
CREATE EXTENSION IF NOT EXISTS pageinspect;    -- raw heap + btree pages
CREATE EXTENSION IF NOT EXISTS pg_walinspect;  -- WAL records via SQL
CREATE EXTENSION IF NOT EXISTS pg_visibility;  -- visibility map bits

DROP TABLE IF EXISTS users;

-- fillfactor 70 leaves room on the page so UPDATEs can stay HOT.
-- autovacuum off so *you* decide when VACUUM runs and can watch it work.
CREATE TABLE users (
  id     int  PRIMARY KEY,
  name   text NOT NULL,
  email  text NOT NULL,
  score  int  NOT NULL DEFAULT 0
) WITH (fillfactor = 70, autovacuum_enabled = false);

CREATE INDEX users_email_idx ON users (email);

INSERT INTO users (id, name, email, score) VALUES
  (1, 'ada',      'ada@lovelace.dev',   10),
  (2, 'grace',    'grace@hopper.dev',   20),
  (3, 'edsger',   'edsger@dijkstra.dev',30),
  (4, 'barbara',  'barbara@liskov.dev', 40),
  (5, 'ken',      'ken@thompson.dev',   50);

CHECKPOINT;  -- start clean: next change to each page will log a full-page image
