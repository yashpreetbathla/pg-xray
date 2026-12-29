// Drives every hands-on stop like a viewer would, and checks what the real Postgres answered.
//   node stops.mjs <outDir> [base] [width] [height] [only…]
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const [out, base = "http://localhost:5199", width = "1440", height = "900", ...only] = process.argv.slice(2);
/** what must be on screen at the end; `then` are more buttons to press, each with what it must lead to */
const EXPECT = {
  "table/ask": { want: /real answer/ },
  "table/page": { want: /new row at \(0,6\).*2 new index entries/ },
  "table/address": { want: /Page, then slot/ },
  "find/tree": { want: /same number of steps/, drawn: /page 872, slot 138/ },
  "find/jump": { want: /looks everywhere/, drawn: /1,274 pages/, then: [["by id", /4 pages/]] },
  "find/limits": { want: /not by lower/, drawn: /read the whole table/, then: [["index on lower(name)", /done. Now ask again/], ["ask again", /jump through the index/]] },
  "update/update": { want: /new row at \(0,6\).*xmax is now.*no new index entries/ },
  "update/hot": { want: /2 new index entries/ },
  "update/clean": { want: /2 dead rows removed/, then: [["add linus", /linus/]] },
  "wal/note": { want: /4 notes, \d+ bytes/ },
  "wal/crash": { want: /never reached the disk/, drawn: /no linus/ },
  "wal/cost": { want: /Keep going/, drawn: /176/, then: [["checkpoint", /216/], ["update", /5,\d\d\d/]] },
  "memory/desk": { want: /already on the desk/, drawn: /1,274 pages from outside/, then: [["run it", /1,274 pages(?! from)/]] },
  "memory/full": { want: /may have to go/, drawn: /counter/, then: [["what's on the desk?", /people/]] },
  "memory/changed": { want: /count again/, drawn: /dirty_pages/, then: [["change 5,000 rows", /done: update/], ["count", /\b[1-9]\d+\b/]] },
  "locks/wait": { want: /No point|added its point/, drawn: /12/ },
  "locks/lock": { want: /row at \(0,1\) is only locked, by \d+.*it's alive/ },
  "locks/deadlock": { want: /looks for a circle/, drawn: /deadlock detected/ },
  "snapshots/photo": { want: /who is still running/, drawn: /\d+:\d+:/, then: [["with a change of my own", /me/]] },
  "snapshots/usual": { want: /new photo/, drawn: /11/ },
  "snapshots/strict": { want: /no point gets lost/, drawn: /could not serialize/ },
  "bloat/size": { want: /Does it grow this time/, drawn: /1,2\d\d/, then: [["VACUUM", /vacuum/], ["VACUUM FULL", /\b63\d\b/]] },
  "bloat/when": { want: /dirty dishes/, drawn: /20000050/, then: [["the real settings", /autovacuum_vacuum_scale/]] },
  "bloat/blocked": { want: /all five could be removed/, drawn: /5 removed/ },
  "plans/choice": { want: /cheaper than all those jumps/, drawn: /read the whole table/, then: [["a few", /jump through the index/]] },
  "plans/wrong": { want: /Five times more/, drawn: /real 4,000/, then: [["tell it", /Now ask again/], ["ask again", /guess (3,[5-9]|4,[0-5])\d\d, real 4,000/]] },
  "joins/loop": { want: /repeat/, drawn: /for each row, look it up/ },
  "joins/hash": { want: /No jumps at all/, drawn: /match with a hash table/ },
  "joins/merge": { want: /stopped after ten/, drawn: /walk two sorted lists/ },
  "joins/memory": { want: /cut into parts/, drawn: /\d+ parts, on disk/, then: [["64 MB", /build the hash table(?!.*parts, on)/]] },
  "numbers/circle": { want: /ask again/, drawn: /age/, then: [["use up 1,000 numbers", /done/], ["how old?", /\b10\d\d\b/]] },
  "numbers/freeze": { want: /5 rows are frozen now/, drawn: /frozen/ },
  "numbers/watch": { want: /set an alarm/, drawn: /steps_left/ },
  "copies/stream": { want: /\d+ notes?, \d+ bytes/, drawn: /deleted/ },
  "copies/standby": { want: /exact copy/, drawn: /read-only transaction/ },
  "copies/changes": { want: /they're rows again/, drawn: /INSERT/ },
};
const jobs = Object.entries(EXPECT).filter(([k]) => !only.length || only.some((o) => k.startsWith(o)));
const total = jobs.length;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--autoplay-policy=no-user-gesture-required"] });
let failed = 0;

async function visit(key, { want, drawn, then = [] }) {
  const [ep, scene] = key.split("/");
  const { scenes } = JSON.parse(readFileSync(new URL(`../src/watch/episodes/${ep}/timings.json`, import.meta.url), "utf8"));
  const end = scenes.find((s) => s.id === scene).end;
  const page = await browser.newPage({ viewport: { width: +width, height: +height } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const read = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.textContent).join(" ").replace(/\s+/g, " "), sel);
  const until = async (sel, re, ms = 14000) => {
    const t0 = Date.now();
    for (;;) {
      const text = await read(sel);
      if (re.test(text)) return text;
      if (Date.now() - t0 > ms) throw new Error(`no ${re} in “${text.slice(-220)}”`);
      await page.waitForTimeout(60);
    }
  };
  try {
    await page.goto(`${base}/#learn/${ep}`);
    await page.waitForSelector(".ink-stage svg");
    await page.evaluate((t) => { const a = document.querySelector("audio"); a.currentTime = t; return a.play().catch(() => undefined); }, end - 1.4);
    await page.waitForSelector(".ink-panel", { timeout: 9000 });
    await page.waitForTimeout(900);
    // guess, run, or go to the next step, until there is nothing left but to watch on
    for (let i = 0; i < 12; i++) {
      const go = page.locator(".ink-options button:enabled, .ink-panel form .ink-main:enabled, .ink-panel button:enabled:has-text('Next: ')").first();
      await go.waitFor({ timeout: i ? 700 : 20000 }).catch((e) => { if (!i) throw e; });
      if (!(await go.count())) break;
      await go.click();
      await page.waitForTimeout(120);
    }
    const said = await until(".ink-said", want);
    if (drawn) await until(".ink-stage svg text", drawn);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${ep}-${scene}.png` });
    for (const [chip, re] of then) {
      await page.getByRole("button", { name: chip, exact: true }).click();
      await until(".ink-stage svg text", re);
    }
    if (then.length) { await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/${ep}-${scene}-then.png` }); }
    const box = await page.getByRole("button", { name: "Keep watching" }).boundingBox();
    if (!box || box.y + box.height > +height) throw new Error("“Keep watching” is off the screen");
    await page.getByRole("button", { name: "Keep watching" }).click();
    await page.waitForTimeout(500);
    const [t, paused] = await page.evaluate(() => [document.querySelector("audio").currentTime, document.querySelector("audio").paused]);
    if (t < end || paused) throw new Error(`did not carry on: ${t}`);
    if (errors.length) throw new Error(errors.join("; "));
    if (process.env.VERBOSE) console.log("ok  ", key, "→", said.slice(0, 120));
  } catch (e) {
    failed++;
    await page.screenshot({ path: `${out}/${ep}-${scene}-FAIL.png` }).catch(() => {});
    console.log("FAIL", key, e.message.split("\n")[0], errors.slice(0, 2).join("; "));
  }
  await page.close();
}
const t0 = Date.now();
await Promise.all(Array.from({ length: 10 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await visit(...j); }));
await browser.close();
console.log(`${total - failed} of ${total} stops passed at ${width}×${height} in ${Math.round((Date.now() - t0) / 1000)}s`);
process.exit(failed ? 1 : 0);
