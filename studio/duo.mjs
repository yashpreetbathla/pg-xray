// Records two real connections (and a primary with its standby) for the lessons about more than one person.
//   npm run duo      needs Docker; starts its own container, opens no ports, removes it at the end
import { execFileSync, spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const NAME = `pgxray-duo-${process.pid}`;
const sh = (...a) => execFileSync("docker", a, { encoding: "utf8" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seed = readFileSync(new URL("../db/seed.sql", import.meta.url), "utf8");

/** A psql that stays open, so a transaction can too. */
function session(port = 5432) {
  const p = spawn("docker", ["exec", "-i", "-u", "postgres", NAME, "psql", "-p", String(port), "-X", "-q", "-A", "-t", "-F", " | ", "-v", "ON_ERROR_STOP=0"]);
  let buf = "";
  const feed = (d) => { buf += d; };
  p.stdout.on("data", feed);
  p.stderr.on("data", feed);
  let n = 0;
  const pending = [];
  return {
    async run(sql, patience = 900) {
      const mark = `__${++n}__`;
      buf = "";
      p.stdin.write(`${sql}\n\\echo ${mark}\n`);
      for (let i = 0; i < patience / 20; i++) {
        if (buf.includes(mark)) return { state: /ERROR:/.test(buf) ? "error" : "ok", out: clean(buf) };
        await sleep(20);
      }
      pending.push(mark);
      return { state: "waiting", out: "" };
    },
    /** the answer to a statement that was waiting */
    async late(patience = 6000) {
      const mark = pending.shift();
      for (let i = 0; i < patience / 20; i++) {
        if (buf.includes(mark)) return { state: /ERROR:/.test(buf) ? "error" : "ok", out: clean(buf) };
        await sleep(20);
      }
      throw new Error("still waiting");
    },
    end: () => p.stdin.end(),
  };
}
const clean = (s) => s.split("\n").filter((l) => l && !/^__\d+__$/.test(l) && !/^(DETAIL|HINT|CONTEXT|LINE)|^\s*\^|^Process/.test(l.trim())).join("\n").trim();

async function play(steps, { ports = [5432, 5432], setup = seed } = {}) {
  const admin = session(5432);
  await admin.run(setup.replace(/CREATE EXTENSION.*\n/g, ""), 8000);
  admin.end();
  const s = { a: session(ports[0]), b: session(ports[1]) };
  const out = [];
  for (const [who, sql, o = {}] of steps) {
    if (o.wait) await sleep(o.wait);
    const r = await s[who].run(o.real ?? sql, o.patience);
    const step = { who, sql, ...r };
    if (o.pick) step.out = o.pick(step.out);
    out.push(step);
    const other = who === "a" ? "b" : "a";
    const blocked = out.findLast((x) => x.who === other && x.state === "waiting" && !x.late);
    if (blocked && o.frees) blocked.late = { after: out.length - 1, ...(await s[other].late()) };
    if (o.settles) {
      // a deadlock: after a second Postgres stops one of the two, and the other goes on
      const first = out.findLast((x) => x.who === other && x.state === "waiting" && !x.late);
      first.late = { after: out.length - 1, ...(await s[other].late()) };
      if (r.state === "waiting") step.late = { after: out.length - 1, ...(await s[who].late()) };
      step.state = "waiting";
      step.late ??= { after: out.length - 1, state: "ok", out: "" };
    }
  }
  s.a.end();
  s.b.end();
  return out;
}

const plus = "UPDATE users SET score = score + 1 WHERE id = 1;";
// The container is new, so nothing here can touch another database.
const read = "SELECT score FROM users WHERE id = 1;";
try {
  sh("run", "-d", "--rm", "--name", NAME, "-e", "POSTGRES_HOST_AUTH_METHOD=trust", "postgres:16", "-c", "wal_level=logical");
  for (let i = 0; i < 100; i++) {
    try { sh("exec", "-u", "postgres", NAME, "psql", "-h", "127.0.0.1", "-c", "select 1"); break; } catch { await sleep(200); }
  }
  // not as a start option: those can't be changed later, and the last recording needs autovacuum on
  sh("exec", "-u", "postgres", NAME, "psql", "-h", "127.0.0.1", "-c", "alter system set autovacuum = off", "-c", "select pg_reload_conf()");
  const duo = {};
  duo.wait = await play([["a", "BEGIN;"], ["a", plus], ["b", plus], ["a", "COMMIT;", { frees: true }], ["b", read]]);
  duo.deadlock = await play([["a", "BEGIN;"], ["b", "BEGIN;"], ["a", plus], ["b", plus.replace("id = 1", "id = 2")], ["a", plus.replace("id = 1", "id = 2"), { patience: 200 }], ["b", plus, { settles: true, patience: 200 }]]);
  duo.committed = await play([["a", "BEGIN;"], ["a", read], ["b", plus], ["a", read], ["a", "COMMIT;"]]);
  duo.repeatable = await play([["a", "BEGIN ISOLATION LEVEL REPEATABLE READ;"], ["a", read], ["b", plus], ["a", read], ["a", plus], ["a", "ROLLBACK;"], ["a", read]]);
  const who = "SELECT pg_backend_pid() AS my_worker;";
  duo.call = await play([["a", who], ["b", who], ["a", who]]);
  const removable = (s) => /tuples: .*/.exec(s)?.[0] ?? s;
  duo.oldquery = await play([
    ["a", "BEGIN ISOLATION LEVEL REPEATABLE READ;"], ["a", "SELECT count(*) FROM users;"], ["b", "UPDATE users SET score = score + 1;"],
    ["b", "VACUUM VERBOSE users;", { pick: removable, patience: 4000 }], ["a", "COMMIT;"], ["b", "VACUUM VERBOSE users;", { pick: removable, patience: 4000 }],
  ]);
  // a real standby, fed by streaming replication
  sh("exec", "-u", "postgres", NAME, "bash", "-c", "echo 'host replication all 127.0.0.1/32 trust' >> $PGDATA/pg_hba.conf && psql -c 'select pg_reload_conf()' && pg_basebackup -h 127.0.0.1 -D /tmp/standby -R -X stream -c fast && echo 'port = 5433' >> /tmp/standby/postgresql.auto.conf && chmod 700 /tmp/standby && pg_ctl -D /tmp/standby -l /tmp/standby.log -w start");
  const add = "INSERT INTO users VALUES (6, 'linus', 'linus@torvalds.dev', 60);";
  duo.standby = await play([["a", "SELECT count(*) FROM users;"], ["b", "SELECT count(*) FROM users;", { wait: 700 }], ["a", add], ["b", "SELECT name FROM users WHERE id = 6;", { wait: 500 }], ["b", "DELETE FROM users WHERE id = 6;"]], { ports: [5432, 5433] });
  sh("exec", "-u", "postgres", NAME, "psql", "-c", "select pg_create_logical_replication_slot('notes', 'test_decoding')");
  duo.logical = await play([
    ["a", add], ["a", plus],
    ["b", "SELECT data FROM pg_logical_slot_get_changes(…);", { real: "SELECT data FROM pg_logical_slot_get_changes('notes', NULL, NULL) WHERE data ~ 'linus|UPDATE' AND data !~ 'ada@.*score.integer.:10';", pick: (s) => s }],
  ]);
  // last, because autovacuum has to stay off while the others are recorded
  sh("exec", "-u", "postgres", NAME, "psql", "-c", "alter system set autovacuum = on", "-c", "select pg_reload_conf()");
  await sleep(1500);
  duo.team = await play([["b", "SELECT 'just waiting' AS hello;"], ["a", "SELECT pid, backend_type FROM pg_stat_activity;", { real: "SELECT pid || '  ' || backend_type FROM pg_stat_activity WHERE backend_type NOT IN ('walsender') ORDER BY backend_type = 'client backend' DESC, backend_type, pid;" }]]);
  writeFileSync(new URL("../src/watch/duo.json", import.meta.url), `${JSON.stringify(duo, null, 1)}\n`);
  for (const [k, v] of Object.entries(duo)) console.log(`\n# ${k}\n${v.map((s) => `${s.who}  ${s.sql.slice(0, 70)}  → ${s.state} ${s.out.replace(/\n/g, " ⏎ ").slice(0, 200)}${s.late ? `  … then (after ${s.late.after}) ${s.late.state} ${s.late.out}` : ""}`).join("\n")}`);
} finally {
  try { sh("rm", "-f", NAME); } catch { /* already gone */ }
}
