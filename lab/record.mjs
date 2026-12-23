// Records the journeys that ship with the site: npm run record
// Every number in src/journey/recordings.json comes from a real run on the lab server.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { crashDuring, reset, run, start } from "./lab.mjs";

const OUT = fileURLToPath(new URL("../src/journey/recordings.json", import.meta.url));

start();
await reset();

const journeys = [];
for (const [id, ...statements] of [
  ["insert", "INSERT INTO users VALUES (4, 'linus');", "CHECKPOINT;"],
  ["select", "SELECT name FROM users WHERE id = 4;"],
  ["update", "UPDATE users SET name = 'margaret' WHERE id = 4;"],
  ["delete", "DELETE FROM users WHERE id = 2;"],
  ["vacuum", "VACUUM users;"],
]) {
  const traces = [];
  for (const sql of statements) {
    // The first INSERT starts cold, so its page has to come from disk.
    const t = await run(sql, { cold: id === "insert" && traces.length === 0 });
    if (!t.ok || !t.signals.length) throw new Error(`${sql} failed: ${t.reply}`);
    traces.push(t);
    console.log(`${id.padEnd(7)} ${String(t.signals.length).padStart(3)} signals  ${sql}`);
  }
  journeys.push({ id, traces });
}

// What a crash really does to that INSERT, before and after it commits.
const crashes = {};
for (const when of ["before", "after"]) {
  await reset();
  crashes[when] = await crashDuring("INSERT INTO users VALUES (4, 'linus');", { committed: when === "after" });
  console.log(`crash ${when} commit:`, crashes[when]);
}
journeys[0].crashes = crashes;
await reset();
writeFileSync(OUT, JSON.stringify(journeys) + "\n");
