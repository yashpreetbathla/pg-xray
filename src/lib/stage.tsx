import { createContext, useContext, type ReactNode } from "react";
import type { RegionId } from "./lessons";

/**
 * "Stage" context: the per-run choreography clock and spotlight regions.
 *  - seq: increments on every run; components key one-shot animations on it
 *  - instant: reduced motion, or the user clicked to skip the choreography
 *  - spotlight: regions to pulse in lemon for a couple of seconds after a run
 */
export type Stage = {
  seq: number;
  instant: boolean;
  playing: boolean;
  spotlight: Set<RegionId>;
  /** WAL contained vacuum-type records (scan line + particles) */
  vacuum: boolean;
  /** run included a HOT update with no new index entries */
  hotNoIndex: boolean;
  /** guided focus is running: everything except the spotlit region dims */
  focusing: boolean;
};

export const STAGE_DEFAULT: Stage = {
  seq: 0,
  instant: true,
  playing: false,
  spotlight: new Set(),
  vacuum: false,
  hotNoIndex: false,
  focusing: false,
};

const Ctx = createContext<Stage>(STAGE_DEFAULT);
export const StageProvider = ({ value, children }: { value: Stage; children: ReactNode }) => (
  <Ctx.Provider value={value}>{children}</Ctx.Provider>
);
export const useStage = () => useContext(Ctx);
export const useSpot = (id: RegionId) => useContext(Ctx).spotlight.has(id);

/** choreography timeline (seconds after the response lands) */
export const T = {
  send: 0,
  wal: 0.2,
  page: 0.35,
  cards: 0.55,
  narr: 0.7,
  end: 1.6,
};
