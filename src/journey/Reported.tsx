import { useState } from "react";
import type { Signal } from "./types";

const HIDE = new Set(["rel", "fork"]);

function detail(s: Signal) {
  return Object.entries(s.data)
    .filter(([k]) => !HIDE.has(k))
    .map(([k, v]) => `${k}=${v}`)
    .join("  ");
}

const MAX = 40;

/** The evidence: what the server itself said at this stop. One line until you ask for more. */
export function Reported({ signals, main }: { signals: Signal[]; main: Signal }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="font-mono text-[12px] leading-[20px] text-dim">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="text-left underline decoration-rule-strong underline-offset-4 transition-colors hover:text-bone"
      >
        Reported by {main.func}() in {main.at.split(":")[0]}
      </button>
      {open ? (
        <ol className="mt-3 max-h-[220px] space-y-2 overflow-y-auto border-l border-rule-strong pl-3">
          {signals.slice(0, MAX).map((s, i) => (
            <li key={i}>
              <span className="text-bone">{s.name}</span> <span className="tabular text-faint">+{s.t.toLocaleString("en")} µs</span>
              <br />
              {s.func}() {s.at}
              {detail(s) ? <><br /><span className="break-words text-faint">{detail(s)}</span></> : null}
            </li>
          ))}
          {signals.length > MAX ? <li className="text-faint">and {(signals.length - MAX).toLocaleString("en")} more</li> : null}
        </ol>
      ) : null}
    </div>
  );
}
