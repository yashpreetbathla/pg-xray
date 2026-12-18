// The UI's data layer. Everything runs in this tab: real Postgres via PGlite (WASM),
// persisted in IndexedDB. No server, no install.
import { engine, LOST_EVENT, OPEN_ELSEWHERE } from "./engine/engine";

export { LOST_EVENT, OPEN_ELSEWHERE };

export const api = {
  ready: engine.ready,
  snapshot: engine.snapshot,
  presets: engine.presets,
  run: engine.run,
  reset: engine.reset,
  wipe: engine.wipe,
  takeOver: engine.takeOver,
};
