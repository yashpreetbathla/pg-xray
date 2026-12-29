import type { ReactNode } from "react";
import type { DuoStep } from "./PlanSketch";

/** [start, end] of every spoken line, in seconds. Written by studio/narrate.mjs. */
export type Timings = {
  duration: number;
  lines: Record<string, [number, number]>;
  scenes: { id: string; start: number; end: number }[];
};

export type LineOptions = {
  /** what the narrator says, when it differs from the caption (e.g. "WAL" → "wall") */
  say?: string;
  /** seconds of silence after the line */
  pause?: number;
  /** seconds to think after a question; the drawing shows a ring filling up */
  think?: number;
};
export type Line = [id: string, text: string, options?: LineOptions];
export type Script = { nav: string[]; scenes: { id: string; title: string; nav: string | null; lines: Line[] }[] };

/** Turns "this line, this far in" into a time. `c("p2", 0.5)` is halfway through line p2. */
export type Cue = ((line: string, frac?: number) => number) & {
  end: (line: string) => number;
  /** when the scene starts and ends */
  start: number;
  stop: number;
};

export type SceneDraw = (props: { c: Cue }) => ReactNode;

export type StopView = "table" | "page" | "index" | "wal" | "runs" | "crash" | "tree" | "plan" | "size" | "duo";

/** The film pauses here and the viewer takes over, on a real Postgres. */
export type Stop = {
  view: StopView;
  title: string;
  ask: string;
  /** run after the seed, so every viewer starts from the same table */
  setup: string[];
  sql: string;
  /** ready-made statements to try */
  chips?: { label: string; sql: string }[];
  /** `before`: for two people, the step the question comes just before */
  guess?: { options: string[]; right: number; why: string; before?: number };
  /** two recorded connections, revealed one step at a time */
  duo?: { steps: DuoStep[]; names: [string, string] };
  /** said once the statement has run */
  after?: string;
  link?: { href: string; label: string };
};

export type Episode = {
  id: string;
  title: string;
  script: Script;
  timings: Timings;
  audio: string;
  scenes: Record<string, SceneDraw>;
  /** keyed by the scene the film stops after */
  stops: Record<string, Stop>;
};
