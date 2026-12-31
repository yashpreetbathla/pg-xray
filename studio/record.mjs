// Records an episode exactly as the site plays it, hands-on stops included, with a visible cursor.
//   node record.mjs <episode> <out.mp4> [base] [workers]
// The page runs on a virtual clock, so every frame is drawn however busy the machine is. Scenes are
// captured side by side and joined; the sound is cut from the narration to the same frame counts.
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import ffmpeg from "ffmpeg-static";
import { chromium } from "playwright-core";

const [id, out, base = "http://localhost:5199", workers = "12"] = process.argv.slice(2);
const FPS = 30;
const RATE = 24000;
const W = 1920;
const H = 1080;
const dir = new URL(`../src/watch/episodes/${id}/`, import.meta.url);
const { scenes } = JSON.parse(readFileSync(new URL("timings.json", dir), "utf8"));
const stopsFile = readFileSync(new URL("../src/watch/stops.ts", import.meta.url), "utf8");
const block = new RegExp(`${{ signs: "sign", locks: "lock", snapshots: "snapshot", plans: "plan", joins: "join", numbers: "number", copies: "copy" }[id] ?? id}Stops: Record<string, Stop> = \\{([\\s\\S]*?)\\n\\};`).exec(stopsFile)[1];
const stops = new Set([...block.matchAll(/^  (\w+): \{$/gm)].map((m) => m[1]));
const tmp = `${out}.parts`;
mkdirSync(tmp, { recursive: true });

/** What the viewer in the recording does at each stop: button text, then seconds to look. Other stops: guess, run, next, until done. */
const VISIT = {
  "signs/root": [["from the start", 3.6], ["from 104,311", 3], ["from 137,251", 3.6], ["from 136,885", 3], ["137,042", 5], ["Keep watching", 0]],
  "signs/split": [["Run it", 4.6], ["100,000 more", 3.6], ["100,000 more", 5], ["Keep watching", 0]],
  "table/ask": [["Run it", 3.6], ["more than 25 points", 3.2], ["Keep watching", 0]],
  "table/page": [["Into a new slot 6", 5.4], ["Keep watching", 0]],
  "table/address": [["Run it", 3.4], ["who lives at (0,5)?", 3], ["Keep watching", 0]],
  "update/update": [["Run it", 5.6], ["Run it again", 5.2], ["Keep watching", 0]],
  "update/hot": [["Only the one on email", 8.4], ["Keep watching", 0]],
  "update/clean": [["Run it", 5.2], ["add linus", 4.6], ["Keep watching", 0]],
  "wal/note": [["One", 9], ["Keep watching", 0]],
  "wal/crash": [["No, the row is gone", 5.4], ["Keep watching", 0]],
  "wal/cost": [["Run it", 2.4], ["checkpoint", 2.4], ["update", 3.4], ["update", 3], ["Keep watching", 0]],
};

const virtual = () => {
  let now = 0;
  let queue = [];
  let n = 0;
  performance.now = () => now;
  window.requestAnimationFrame = (f) => (queue.push([++n, f]), n);
  window.cancelAnimationFrame = (i) => { queue = queue.filter(([k]) => k !== i); };
  window.__tick = (ms) => {
    now += ms;
    const due = queue;
    queue = [];
    for (const [, f] of due) f(now);
  };
  // the narration, on the same clock
  const M = HTMLMediaElement.prototype;
  const st = new WeakMap();
  const s = (m) => st.get(m) ?? (st.set(m, { at: 0, since: null }), st.get(m));
  const time = (m) => s(m).at + (s(m).since === null ? 0 : (now - s(m).since) / 1000);
  Object.defineProperty(M, "currentTime", { get() { return time(this); }, set(v) { s(this).at = v; if (s(this).since !== null) s(this).since = now; } });
  Object.defineProperty(M, "paused", { get() { return s(this).since === null; } });
  M.play = function () { if (s(this).since === null) { s(this).since = now; this.dispatchEvent(new Event("play")); } return Promise.resolve(); };
  M.pause = function () { if (s(this).since !== null) { s(this).at = time(this); s(this).since = null; this.dispatchEvent(new Event("pause")); } };
  window.addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.id = "__cursor";
    c.style.cssText = "position:fixed;left:0;top:0;z-index:99999;pointer-events:none;display:none";
    c.innerHTML = '<svg width="34" height="40" viewBox="0 0 17 20"><path d="M1 1 L1 16 L5 12.4 L7.6 18.4 L10.4 17.2 L7.8 11.4 L13 11 Z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>';
    document.body.append(c);
  });
};

const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

async function capture(browser, job) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.addInitScript(virtual);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  await page.goto(`${base}/#learn${job.path ? "" : `/${id}`}`);
  await page.waitForSelector(job.path ? ".ink-path" : ".ink-stage svg");
  await page.evaluate(() => document.fonts.ready);

  const enc = spawn(ffmpeg, ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-threads", "2", "-r", String(FPS), job.file], { stdio: ["pipe", "inherit", "inherit"] });
  let frames = 0;
  const frame = async (before) => {
    await page.evaluate((ms) => new Promise((ok) => { window.__tick(ms); setTimeout(ok, 0); }), 1000 / FPS);
    if (before) await before();
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 93, optimizeForSpeed: true });
    if (!enc.stdin.write(Buffer.from(data, "base64"))) await once(enc.stdin, "drain");
    frames++;
  };
  const hold = async (s) => { for (let i = 0; i < Math.round(s * FPS); i++) await frame(); };
  let mouse = [1500, 960];
  const cursor = async ([x, y], show = true) => {
    mouse = [x, y];
    await page.mouse.move(x, y);
    await page.evaluate(([a, b, on]) => { const c = document.getElementById("__cursor"); c.style.display = on ? "block" : "none"; c.style.transform = `translate(${a}px,${b}px)`; }, [x, y, show]);
  };
  const find = (text) => page.evaluate((t) => {
    const hit = [...document.querySelectorAll(".ink-panel button, a.ink-step")].find((b) => (b.querySelector("h3") ?? b).textContent.trim() === t && !b.disabled)
      ?? [...document.querySelectorAll(".ink-sign")].find((g) => g.getAttribute("aria-label").startsWith(t));
    if (!hit) return null;
    hit.scrollIntoView({ block: "nearest" });
    const r = hit.getBoundingClientRect();
    return [r.left + Math.min(r.width * 0.55, 190), r.top + r.height * 0.6];
  }, text);
  const click = async (text) => {
    let to = null;
    for (let i = 0; !to; i++) {
      to = await find(text);
      if (!to && i > 300) throw new Error(`${job.key}: no button "${text}"`);
      if (!to) await page.waitForTimeout(50);
    }
    const from = mouse;
    const n = Math.round(0.75 * FPS);
    for (let i = 1; i <= n; i++) {
      const p = ease(i / n);
      await frame(() => cursor([from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p]));
    }
    await hold(0.25);
    await page.mouse.click(...to);
    // the statement runs in real time; the film's clock waits for it
    await page.waitForTimeout(60);
    await page.waitForFunction(() => ![...document.querySelectorAll(".ink-panel button")].some((b) => b.textContent === "Running…"), null, { polling: 40, timeout: 20000 });
  };

  let speech;
  if (job.path) {
    await cursor(mouse);
    await hold(2.6);
    const max = await page.evaluate(() => { const el = document.querySelector(".ink"); return el.scrollHeight - el.clientHeight; });
    const scroll = async (a, b, s) => { const n = Math.round(s * FPS); for (let i = 1; i <= n; i++) await frame(() => page.evaluate((y) => { document.querySelector(".ink").scrollTop = y; }, a + (b - a) * ease(i / n))); };
    await scroll(0, max, 3.4);
    await hold(1.6);
    await scroll(max, 0, 1.6);
    await click(job.path);
    speech = [];
  } else {
    const { start, end } = job.scene;
    await page.evaluate((t) => { const a = document.querySelector("audio"); a.pause(); a.currentTime = t; return a.play(); }, start);
    const visit = VISIT[job.key];
    const len = end - (stops.has(job.scene.id) ? 0.45 : 0) - start;
    if (!stops.has(job.scene.id)) await hold(len);
    else {
      while (!(await page.evaluate(() => !!document.querySelector(".ink-panel")))) {
        await frame();
        if (frames > (len + 2) * FPS) throw new Error(`${job.key}: the stop never opened`);
      }
      await cursor(mouse);
      await hold(2.2);
      if (!visit) {
        const next = () => page.evaluate(() => [...document.querySelectorAll(".ink-options button:enabled, .ink-panel form .ink-main:enabled, .ink-panel button:enabled")].find((b) => b.closest(".ink-options") || (b.classList.contains("ink-main") && b.textContent !== "Keep watching"))?.textContent.trim() ?? null);
        for (let i = 0; i < 12; i++) {
          const text = await next();
          if (!text) break;
          await click(text);
          await hold(text.startsWith("Next: ") ? 2.6 : 5.5);
        }
        await click("Keep watching");
      }
      for (const [text, look] of visit ?? []) {
        if (text === "Keep watching") { await click(text); break; }
        await click(text);
        await hold(look);
      }
    }
    speech = [start, start + len];
  }
  enc.stdin.end();
  await once(enc, "close");
  await page.close();
  if (errors.length) throw new Error(`${job.key}: ${errors[0]}`);
  return { frames, speech };
}

const jobs = [
  ...(id === "table" ? [{ key: "path", path: "What a table really is" }] : []),
  ...scenes.map((scene) => ({ key: `${id}/${scene.id}`, scene })),
].map((j, i) => ({ ...j, i, file: `${tmp}/${String(i).padStart(2, "0")}.mp4` }));

const t0 = Date.now();
// longest first, so the last worker isn't left alone with a big one
const queue = [...jobs].sort((a, b) => (b.scene ? b.scene.end - b.scene.start + (VISIT[b.key] ? 18 : 0) : 10) - (a.scene ? a.scene.end - a.scene.start + (VISIT[a.key] ? 18 : 0) : 10));
const done = [];
await Promise.all(Array.from({ length: Math.min(+workers, jobs.length) }, async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    for (let j = queue.shift(); j; j = queue.shift()) done[j.i] = await capture(browser, j);
  } finally {
    await browser.close();
  }
}));

const pcm = spawnSync(ffmpeg, ["-v", "error", "-i", new URL("narration.mp3", dir).pathname, "-f", "s16le", "-ar", String(RATE), "-ac", "1", "-"], { maxBuffer: 1 << 30 }).stdout;
const total = done.reduce((s, d) => s + d.frames, 0);
const sound = Buffer.alloc(Math.round((total / FPS) * RATE) * 2);
let f = 0;
for (const d of done) {
  if (d.speech.length) {
    const [a, b] = d.speech.map((s) => Math.round(s * RATE) * 2);
    pcm.copy(sound, Math.round((f / FPS) * RATE) * 2, a, Math.min(b, pcm.length));
  }
  f += d.frames;
}
writeFileSync(`${tmp}/sound.raw`, sound);
writeFileSync(`${tmp}/list.txt`, jobs.map((j) => `file '${j.file}'`).join("\n"));
const r = spawnSync(ffmpeg, ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", `${tmp}/list.txt`, "-f", "s16le", "-ar", String(RATE), "-ac", "1", "-i", `${tmp}/sound.raw`, "-c:v", "copy", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", out], { stdio: "inherit" });
if (r.status !== 0) process.exit(1);
rmSync(tmp, { recursive: true });
console.log(`${id}: ${jobs.length} parts, ${total} frames, ${Math.floor(total / FPS / 60)}m ${Math.round((total / FPS) % 60)}s of film in ${Math.round((Date.now() - t0) / 1000)}s`);
process.exit(0);
