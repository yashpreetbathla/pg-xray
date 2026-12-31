import * as stops from "./stops";
import type { Episode, Script, Stop, Timings } from "./types";

// one folder per lesson, see studio/README.md
const scripts = import.meta.glob<Script>("./episodes/*/script.json", { eager: true, import: "default" });
const timings = import.meta.glob<Timings>("./episodes/*/timings.json", { eager: true, import: "default" });
const audio = import.meta.glob<string>("./episodes/*/narration.mp3", { eager: true, query: "?url", import: "default" });
const scenes = import.meta.glob<Episode["scenes"]>("./episodes/*/scenes.tsx", { eager: true, import: "scenes" });

const film = (id: string, title: string, hands: Record<string, Stop>): Episode => {
  const dir = `./episodes/${id}`;
  return { id, title, script: scripts[`${dir}/script.json`], timings: timings[`${dir}/timings.json`], audio: audio[`${dir}/narration.mp3`], scenes: scenes[`${dir}/scenes.tsx`], stops: hands };
};

export type Step = { about: string; episode: Episode };

/** The whole road, in the order it's meant to be walked. */
export const COURSE: { level: string; steps: Step[] }[] = [
  {
    level: "From zero",
    steps: [
      { about: "Memory, disk, bytes, files, and what a server is", episode: film("start", "The first words", stops.startStops) },
      { about: "SQL, pages, slots, and the address of a row", episode: film("table", "What a table really is", stops.tableStops) },
      { about: "Rows, columns, primary keys, and the word WHERE", episode: film("key", "How to point at one row", stops.keyStops) },
      { about: "Leaves, signs, root and levels: walk down a tree yourself", episode: film("signs", "What is a signpost?", stops.signStops) },
      { about: "B-trees: one person in 200,000, with four pages", episode: film("find", "How Postgres finds one row", stops.findStops) },
    ],
  },
  {
    level: "How it works inside",
    steps: [
      { about: "Transactions, commit and rollback", episode: film("package", "All of it, or nothing", stops.packageStops) },
      { about: "Row versions, HOT updates, dead rows and VACUUM", episode: film("update", "Postgres never changes a row", stops.updateStops) },
      { about: "WAL, crashes, checkpoints, and what they cost", episode: film("wal", "The note before the change", stops.walStops) },
      { about: "Shared buffers: what stays in memory, and what has to go", episode: film("memory", "The desk and the shelf", stops.memoryStops) },
    ],
  },
  {
    level: "Many people at once",
    steps: [
      { about: "Connections, processes, and the helpers in the background", episode: film("team", "Who works in there?", stops.teamStops) },
      { about: "Row locks, waiting, and deadlocks", episode: film("locks", "Two people, one row", stops.lockStops) },
      { about: "Snapshots and isolation levels", episode: film("snapshots", "What can you see?", stops.snapshotStops) },
      { about: "Autovacuum, bloat, and the forgotten transaction", episode: film("bloat", "When VACUUM can't keep up", stops.bloatStops) },
    ],
  },
  {
    level: "Really ahead",
    steps: [
      { about: "EXPLAIN, word by word: scan, cost, rows, loops, buffers", episode: film("explain", "How to read a plan", stops.explainStops) },
      { about: "Costs, statistics, and why the guess is sometimes wrong", episode: film("plans", "How Postgres makes a plan", stops.planStops) },
      { about: "Nested loop, hash join, merge join, and work_mem", episode: film("joins", "Three ways to join", stops.joinStops) },
      { about: "Transaction id wraparound, and freezing", episode: film("numbers", "Running out of numbers", stops.numberStops) },
      { about: "Replication, standbys, and logical decoding", episode: film("copies", "Sending the notes away", stops.copyStops) },
    ],
  },
];

export const EPISODES = COURSE.flatMap((l) => l.steps).map((s) => s.episode);
