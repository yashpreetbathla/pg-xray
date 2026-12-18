import { RotateCcw } from "lucide-react";

type Props = {
  online: boolean | null;
  resetting: boolean;
  onReset: () => void;
  table?: string;
  version?: string;
};

export function TopBar({ online, resetting, onReset, table = "users", version }: Props) {
  return (
    <header className="flex h-14 shrink-0 items-center border-b border-rule px-5">
      <div className="flex flex-1 items-center gap-2.5">
        <span
          aria-hidden
          className="grid h-[18px] w-[18px] place-items-center bg-lemon font-mono text-[12px] font-bold leading-none text-black"
        >
          X
        </span>
        <span className="text-[16px] tracking-head text-bone">pg x-ray</span>
      </div>

      <div className="hidden font-mono text-[11px] text-faint md:block">
        postgres {version ? version.split(" ")[0] : "…"} · running in your browser · table {table}
      </div>

      <div className="flex flex-1 items-center justify-end gap-5">
        <div className="flex items-center gap-2 font-mono text-[11px]" role="status" aria-live="polite">
          {online ? (
            <>
              <span className="pulse-square block h-2 w-2 bg-lemon" aria-hidden />
              <span className="text-dim">postgres ready</span>
            </>
          ) : online === false ? (
            <>
              <span className="block h-2 w-2 border border-faint" aria-hidden />
              <span className="text-faint">postgres not running here</span>
            </>
          ) : (
            <span className="text-faint">booting postgres…</span>
          )}
        </div>
        <button type="button" className="btn-secondary" onClick={onReset} disabled={resetting || !online}>
          <RotateCcw size={13} strokeWidth={1.5} className={resetting ? "animate-spin motion-reduce:animate-none" : ""} />
          reset table
        </button>
      </div>
    </header>
  );
}
