import { motion } from "framer-motion";
import { useState } from "react";
import { useReveal } from "@/lib/motion";
import { api, OPEN_ELSEWHERE } from "@/api";
import { Terminal } from "./Terminal";

/** Shown when Postgres can't run in this tab: another tab owns it, or it failed to boot. */
export function EmptyState({ error, onRecovered }: { error?: string | null; onRecovered: () => void }) {
  const reveal = useReveal();
  const [busy, setBusy] = useState(false);
  const elsewhere = error === OPEN_ELSEWHERE;

  const takeOver = async () => {
    setBusy(true);
    try {
      await api.takeOver();
      onRecovered();
    } finally {
      setBusy(false);
    }
  };
  const wipe = async () => {
    setBusy(true);
    await api.wipe();
    window.location.reload();
  };

  return (
    <div className="grid h-full place-items-center p-8">
      <motion.div {...reveal} className="w-full max-w-[560px]">
        {elsewhere ? (
          <>
            <h1 className="mb-2 text-[32px] leading-none">PG X-Ray is open in another tab.</h1>
            <p className="mb-6 text-[14px] text-dim">
              Your Postgres lives in this browser's IndexedDB, and only one tab can run it at a time (two copies
              writing the same data directory would corrupt it). Use it here and the other tab will step aside.
            </p>
            <div className="flex gap-3">
              <button type="button" className="btn-primary" onClick={takeOver} disabled={busy}>
                {busy ? "moving…" : "Use it here"}
              </button>
            </div>
            <p className="mt-4 font-mono text-[11px] text-faint">
              or close the other tab: this one connects automatically
            </p>
          </>
        ) : (
          <>
            <h1 className="mb-2 text-[32px] leading-none">Postgres couldn't start.</h1>
            <p className="mb-6 text-[14px] text-dim">
              PG X-Ray runs a real Postgres inside this tab (WebAssembly) and keeps its data in your browser's
              IndexedDB. Something went wrong booting it. Wiping the local copy usually fixes it.
            </p>
            <Terminal path="~/pg-xray">
              <div className="space-y-1 bg-well px-4 py-4 font-mono text-[13px] leading-[22px]">
                <div className="text-faint">error: {error ?? "unknown"}</div>
              </div>
            </Terminal>
            <div className="mt-5 flex gap-3">
              <button type="button" className="btn-primary" onClick={wipe} disabled={busy}>
                {busy ? "wiping…" : "Wipe local data & retry"}
              </button>
              <button type="button" className="btn-secondary" onClick={() => window.location.reload()}>
                Reload
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
