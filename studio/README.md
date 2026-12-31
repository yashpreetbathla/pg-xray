# Studio

The tools that make the films in `src/watch`. The site doesn't need any of this to build or run.

```bash
cd studio && npm install
npm run facts              # record the pages, plans and sizes the films draw (src/watch/facts.json)
npm run duo                # record two connections, and a primary with its standby (needs Docker)
npm run narrate            # speak every script.json; or one: npm run narrate -- locks
```

A lesson is a folder in `src/watch/episodes`:

| File | What it is |
|---|---|
| `script.json` | the words, line by line. Edit this, then run `narrate` |
| `narration.mp3`, `timings.json` | written by `narrate`: the voice, and when each line starts |
| `scenes.tsx` | the drawings. Every one is a function of the time, cued by line: `c("p2", 0.5)` is halfway through line `p2` |

The hands-on stops are in `src/watch/stops.ts`. Every ready-made statement there comes with a sentence that explains it.

A word that a beginner may not know needs an entry in `src/watch/words.ts`. It's then explained under the film when the
narrator first says it, and it can be tapped in the hands-on stops.

## Checking a change

With the site running (`npm run dev -- --port 5199`), and `CHROME` set to a Chromium binary:

```bash
node commands.mjs          # runs every ready-made statement, and fails on an error or a missing explanation
node stops.mjs out         # goes through every hands-on stop and checks what Postgres answered
node sheet.mjs locks out   # three pictures of every scene in one lesson
node record.mjs locks locks.mp4   # films a lesson being used, with sound
```

## Credits

The voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), running offline. The handwriting is
[Shantell Sans](https://shantellsans.com) (OFL).
