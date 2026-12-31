// Speaks every script.json and writes narration.mp3 + timings.json next to it.
//   npm run narrate [episode…]
// Offline: Kokoro (Apache-2.0) runs on this machine. Lines are cached, so an edit re-speaks only itself.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import ffmpeg from "ffmpeg-static";
import { KokoroTTS } from "kokoro-js";

const EPISODES = new URL("../src/watch/episodes/", import.meta.url);
const CACHE = new URL("./.cache/", import.meta.url);
const VOICE = "af_heart";
const SPEED = 0.8; // about 160 words a minute: easy to follow, also when English is your second language
const RATE = 24000;
const LEAD = 1.1; // quiet at the start of a scene, while its title is drawn
const TAIL = 1.1;
const PAUSE = 0.7;

/** How the narrator reads the words that are spelled for the eye. A line's own `say` wins. */
const SOUNDS = [
  [/\bids\b/g, "I Ds"], [/\bid\b/g, "I D"], [/\bctid\b/g, "C T I D"], [/\bxmin\b/g, "X min"], [/\bxmax\b/g, "X max"],
  [/\bSQL\b/g, "S Q L"], [/\bMVCC\b/g, "M V C C"], [/\bWAL\b/g, "wall"], [/\bB-tree\b/g, "B tree"], [/\bHOT\b/g, "hot"],
  [/\b[Aa]utovacuum\b/g, "auto vacuum"], [/\bVACUUM\b/g, "vacuum"], [/\bFULL\b/g, "full"], [/\bANALYZE\b/g, "analyze"], [/\bEXPLAIN\b/g, "explain"],
  [/\bseq\b/g, "seek"], [/\bSeq\b/g, "Seek"], [/\b(ada|grace|linus|ken)\b/g, (n) => n[0].toUpperCase() + n.slice(1)],
];
const pronounce = (text) => SOUNDS.reduce((t, [from, to]) => t.replace(from, to), text);

mkdirSync(CACHE, { recursive: true });
let tts;

async function speak(text) {
  const file = new URL(`${createHash("sha1").update(`${VOICE}|${SPEED}|${text}`).digest("hex")}.f32`, CACHE);
  if (existsSync(file)) return new Float32Array(new Uint8Array(readFileSync(file)).buffer);
  tts ??= await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
  const { audio } = await tts.generate(text, { voice: VOICE, speed: SPEED });
  let a = 0;
  let b = audio.length - 1;
  while (a < b && Math.abs(audio[a]) < 0.008) a++;
  while (b > a && Math.abs(audio[b]) < 0.008) b--;
  const cut = audio.slice(Math.max(0, a - RATE * 0.03), Math.min(audio.length, b + RATE * 0.08));
  // written aside first, so a stopped run never leaves half a line in the cache
  const half = new URL(`${file.href}.${process.pid}`);
  writeFileSync(half, new Uint8Array(cut.buffer));
  renameSync(half, file);
  return cut;
}

const wanted = process.argv.slice(2);
for (const id of readdirSync(EPISODES)) {
  const dir = new URL(`${id}/`, EPISODES);
  if (!existsSync(new URL("script.json", dir)) || (wanted.length && !wanted.includes(id))) continue;
  const script = JSON.parse(readFileSync(new URL("script.json", dir), "utf8"));
  const parts = [];
  const timings = { duration: 0, lines: {}, scenes: [] };
  let t = 0;
  const quiet = (s) => {
    parts.push(new Float32Array(Math.round(s * RATE)));
    t += Math.round(s * RATE) / RATE;
  };
  for (const scene of script.scenes) {
    const start = t;
    quiet(LEAD);
    for (const [line, text, o = {}] of scene.lines) {
      if (timings.lines[line]) throw new Error(`${id}: line "${line}" is used twice`);
      const audio = await speak(o.say ?? pronounce(text));
      parts.push(audio);
      timings.lines[line] = [round(t), round(t + audio.length / RATE)];
      t += audio.length / RATE;
      quiet((o.pause ?? PAUSE) + (o.think ?? 0));
    }
    quiet(TAIL);
    timings.scenes.push({ id: scene.id, start: round(start), end: round(t) });
  }
  timings.duration = round(t);

  const pcm = Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength)));
  const raw = new URL(`./.cache/${id}.pcm`, import.meta.url);
  writeFileSync(raw, pcm);
  const mp3 = new URL("narration.mp3", dir);
  const r = spawnSync(ffmpeg, ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "1", "-i", raw.pathname, "-af", "volume=1.6,alimiter=limit=0.9", "-c:a", "libmp3lame", "-b:a", "48k", mp3.pathname], { stdio: "inherit" });
  if (r.status !== 0) throw new Error("ffmpeg failed");
  rmSync(raw);
  writeFileSync(new URL("timings.json", dir), `${JSON.stringify(timings)}\n`);
  console.log(`${id}: ${script.scenes.length} scenes, ${Object.keys(timings.lines).length} lines, ${Math.floor(t / 60)}m ${Math.round(t % 60)}s`);
}

function round(x) {
  return Math.round(x * 1000) / 1000;
}
