import type { Preset, RunResult, Snapshot } from "@shared/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) msg = body.error;
    } catch {
      /* not json */
    }
    throw new ApiError(msg, res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  snapshot: () => request<Snapshot>("/api/snapshot"),
  presets: () => request<Preset[]>("/api/presets"),
  run: (sql: string) =>
    request<RunResult>("/api/run", { method: "POST", body: JSON.stringify({ sql }) }),
  reset: () => request<Snapshot>("/api/reset", { method: "POST" }),
};
