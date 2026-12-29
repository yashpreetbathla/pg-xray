// Contact sheet of an episode: three moments of every scene. node sheet.mjs <episode> <outDir> [baseUrl]
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const [id, out, base = "http://localhost:5199"] = process.argv.slice(2);
const timings = JSON.parse(readFileSync(new URL(`../src/watch/episodes/${id}/timings.json`, import.meta.url), "utf8"));
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const times = timings.scenes.flatMap((s) => [0.4, 0.7, 0.955].map((f, i) => ({ s, i, t: s.start + (s.end - s.start) * f })));
const errors = new Set();
await Promise.all(
  [0, 1, 2, 3].map(async (w) => {
    const page = await browser.newPage({ viewport: { width: 1040, height: 700 } });
    page.on("pageerror", (e) => errors.add(e.message));
    page.on("console", (m) => m.type() === "error" && errors.add(m.text()));
    await page.goto(`${base}/#learn/${id}`);
    await page.waitForSelector(".ink-stage svg text, .ink-stage .ink-btn");
    await page.evaluate(() => document.querySelector("audio").pause());
    for (const [n, { s, i, t }] of times.entries()) {
      if (n % 4 !== w) continue;
      await page.evaluate((x) => new Promise((ok) => { const a = document.querySelector("audio"); a.addEventListener("seeked", () => requestAnimationFrame(() => requestAnimationFrame(ok)), { once: true }); a.currentTime = x; }), t);
      await page.waitForTimeout(60);
      await page.locator(".ink-stage").screenshot({ path: `${out}/${id}-${String(timings.scenes.indexOf(s)).padStart(2, "0")}-${i}.png` });
    }
  }),
);
await browser.close();
console.log(id, times.length, "shots", [...errors].slice(0, 6));
