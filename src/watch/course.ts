import type { Episode, Script, Timings } from "./types";
import tableAudio from "./episodes/table/narration.mp3";
import tableScript from "./episodes/table/script.json";
import tableTimings from "./episodes/table/timings.json";
import { scenes as tableScenes } from "./episodes/table/scenes";
import findAudio from "./episodes/find/narration.mp3";
import findScript from "./episodes/find/script.json";
import findTimings from "./episodes/find/timings.json";
import { scenes as findScenes } from "./episodes/find/scenes";
import updateAudio from "./episodes/update/narration.mp3";
import updateScript from "./episodes/update/script.json";
import updateTimings from "./episodes/update/timings.json";
import { scenes as updateScenes } from "./episodes/update/scenes";
import walAudio from "./episodes/wal/narration.mp3";
import walScript from "./episodes/wal/script.json";
import walTimings from "./episodes/wal/timings.json";
import { scenes as walScenes } from "./episodes/wal/scenes";
import memoryAudio from "./episodes/memory/narration.mp3";
import memoryScript from "./episodes/memory/script.json";
import memoryTimings from "./episodes/memory/timings.json";
import { scenes as memoryScenes } from "./episodes/memory/scenes";
import locksAudio from "./episodes/locks/narration.mp3";
import locksScript from "./episodes/locks/script.json";
import locksTimings from "./episodes/locks/timings.json";
import { scenes as locksScenes } from "./episodes/locks/scenes";
import snapshotsAudio from "./episodes/snapshots/narration.mp3";
import snapshotsScript from "./episodes/snapshots/script.json";
import snapshotsTimings from "./episodes/snapshots/timings.json";
import { scenes as snapshotsScenes } from "./episodes/snapshots/scenes";
import bloatAudio from "./episodes/bloat/narration.mp3";
import bloatScript from "./episodes/bloat/script.json";
import bloatTimings from "./episodes/bloat/timings.json";
import { scenes as bloatScenes } from "./episodes/bloat/scenes";
import plansAudio from "./episodes/plans/narration.mp3";
import plansScript from "./episodes/plans/script.json";
import plansTimings from "./episodes/plans/timings.json";
import { scenes as plansScenes } from "./episodes/plans/scenes";
import joinsAudio from "./episodes/joins/narration.mp3";
import joinsScript from "./episodes/joins/script.json";
import joinsTimings from "./episodes/joins/timings.json";
import { scenes as joinsScenes } from "./episodes/joins/scenes";
import numbersAudio from "./episodes/numbers/narration.mp3";
import numbersScript from "./episodes/numbers/script.json";
import numbersTimings from "./episodes/numbers/timings.json";
import { scenes as numbersScenes } from "./episodes/numbers/scenes";
import copiesAudio from "./episodes/copies/narration.mp3";
import copiesScript from "./episodes/copies/script.json";
import copiesTimings from "./episodes/copies/timings.json";
import { scenes as copiesScenes } from "./episodes/copies/scenes";
import { tableStops, findStops, updateStops, walStops, memoryStops, lockStops, snapshotStops, bloatStops, planStops, joinStops, numberStops, copyStops } from "./stops";

type Parts = Omit<Episode, "script" | "timings"> & { script: unknown; timings: unknown };
const film = (p: Parts): Episode => ({ ...p, script: p.script as Script, timings: p.timings as Timings });

const table = film({ id: "table", title: "What a table really is", script: tableScript, timings: tableTimings, audio: tableAudio, scenes: tableScenes, stops: tableStops });
const find = film({ id: "find", title: "How Postgres finds one row", script: findScript, timings: findTimings, audio: findAudio, scenes: findScenes, stops: findStops });
const update = film({ id: "update", title: "Postgres never changes a row", script: updateScript, timings: updateTimings, audio: updateAudio, scenes: updateScenes, stops: updateStops });
const wal = film({ id: "wal", title: "The note before the change", script: walScript, timings: walTimings, audio: walAudio, scenes: walScenes, stops: walStops });
const memory = film({ id: "memory", title: "The desk and the shelf", script: memoryScript, timings: memoryTimings, audio: memoryAudio, scenes: memoryScenes, stops: memoryStops });
const locks = film({ id: "locks", title: "Two people, one row", script: locksScript, timings: locksTimings, audio: locksAudio, scenes: locksScenes, stops: lockStops });
const snapshots = film({ id: "snapshots", title: "What can you see?", script: snapshotsScript, timings: snapshotsTimings, audio: snapshotsAudio, scenes: snapshotsScenes, stops: snapshotStops });
const bloat = film({ id: "bloat", title: "When VACUUM can't keep up", script: bloatScript, timings: bloatTimings, audio: bloatAudio, scenes: bloatScenes, stops: bloatStops });
const plans = film({ id: "plans", title: "How Postgres makes a plan", script: plansScript, timings: plansTimings, audio: plansAudio, scenes: plansScenes, stops: planStops });
const joins = film({ id: "joins", title: "Three ways to join", script: joinsScript, timings: joinsTimings, audio: joinsAudio, scenes: joinsScenes, stops: joinStops });
const numbers = film({ id: "numbers", title: "Running out of numbers", script: numbersScript, timings: numbersTimings, audio: numbersAudio, scenes: numbersScenes, stops: numberStops });
const copies = film({ id: "copies", title: "Sending the notes away", script: copiesScript, timings: copiesTimings, audio: copiesAudio, scenes: copiesScenes, stops: copyStops });

export type Step = { about: string; episode: Episode };

/** The whole road, in the order it's meant to be walked. */
export const COURSE: { level: string; steps: Step[] }[] = [
  {
    level: "From zero",
    steps: [
      { about: "SQL, pages, slots, and the address of a row", episode: table },
      { about: "B-trees: one person in 200,000, with four pages", episode: find },
    ],
  },
  {
    level: "How it works inside",
    steps: [
      { about: "Row versions, HOT updates, dead rows and VACUUM", episode: update },
      { about: "WAL, crashes, checkpoints, and what they cost", episode: wal },
      { about: "Shared buffers: what stays in memory, and what has to go", episode: memory },
    ],
  },
  {
    level: "Many people at once",
    steps: [
      { about: "Row locks, waiting, and deadlocks", episode: locks },
      { about: "Snapshots and isolation levels", episode: snapshots },
      { about: "Autovacuum, bloat, and the forgotten transaction", episode: bloat },
    ],
  },
  {
    level: "Really ahead",
    steps: [
      { about: "Costs, statistics, and reading EXPLAIN", episode: plans },
      { about: "Nested loop, hash join, merge join, and work_mem", episode: joins },
      { about: "Transaction id wraparound, and freezing", episode: numbers },
      { about: "Replication, standbys, and logical decoding", episode: copies },
    ],
  },
];

export const EPISODES = COURSE.flatMap((l) => l.steps).map((s) => s.episode);
