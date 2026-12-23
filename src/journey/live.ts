import type { Trace } from "./types";

/** True only under `npm run live`, where the dev server is wired to a signal-emitting Postgres. */
declare const __PGXRAY_LIVE__: boolean;
export const LIVE = __PGXRAY_LIVE__;

async function post<T>(path: string, body: unknown = {}): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-pg-xray": "1" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "The lab server didn't answer.");
  return data as T;
}

export const live = {
  run: (sql: string) => post<Trace>("/live/run", { sql }),
  reset: () => post<{ ok: true }>("/live/reset"),
};
