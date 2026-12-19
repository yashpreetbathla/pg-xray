import { motion } from "framer-motion";
import { useSimple } from "@/lib/view";
import { Moon, RotateCcw, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { EASE } from "@/lib/motion";
import { useView, type ViewMode } from "@/lib/view";

function ViewSwitch() {
  const { view, setView } = useView();
  const opts: { id: ViewMode; label: string; hint: string }[] = [
    { id: "simple", label: "Simple", hint: "Only what this step changed" },
    { id: "detailed", label: "Detailed", hint: "Every tuple, chip and WAL record" },
  ];
  return (
    <div role="radiogroup" aria-label="View" className="inline-grid shrink-0 grid-cols-2 whitespace-nowrap border border-rule-strong font-mono text-[11px]">
      {opts.map((o) => {
        const on = view === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.hint}
            onClick={() => setView(o.id)}
            className={`relative h-7 px-2.5 transition-colors sm:px-3 duration-200 ${on ? "text-ground" : "text-faint hover:text-bone"}`}
          >
            {on ? <motion.span layoutId="view-pill" className="absolute inset-0 bg-bone" transition={{ duration: 0.35, ease: EASE }} /> : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function ThemeButton() {
  const { theme, toggle } = useTheme();
  const next = theme === "light" ? "dark" : "light";
  const Icon = theme === "light" ? Moon : Sun;
  return (
    <button type="button" className="btn-secondary" onClick={toggle} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      <Icon size={13} strokeWidth={1.5} />
    </button>
  );
}

type Props = {
  online: boolean | null;
  resetting: boolean;
  onReset: () => void;
  table?: string;
  version?: string;
};

export function TopBar({ online, resetting, onReset, table = "users", version }: Props) {
  const simple = useSimple();
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-rule px-4 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          aria-hidden
          className="grid h-[18px] w-[18px] place-items-center bg-lemon font-mono text-[12px] font-bold leading-none text-ground"
        >
          X
        </span>
        <span className="truncate text-[16px] tracking-head text-bone">pg x-ray</span>
      </div>

      <div className={`hidden font-mono text-[11px] text-faint ${simple ? "" : "md:block"}`}>
        postgres {version ? version.split(" ")[0] : "…"} · running in your browser · table {table}
      </div>

      <div className="flex flex-1 items-center justify-end gap-3 sm:gap-5">
        <ViewSwitch />
        <div className="hidden items-center gap-2 font-mono text-[11px] sm:flex" role="status" aria-live="polite">
          {online ? (
            <>
              <span className="pulse-square block h-2 w-2 bg-lemon" aria-hidden />
              <span className={`text-dim ${simple ? "sr-only" : "hidden sm:inline"}`}>postgres ready</span>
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
        <ThemeButton />
        <button type="button" className="btn-secondary" onClick={onReset} disabled={resetting || !online} aria-label="reset table" title="reset table">
          <RotateCcw size={13} strokeWidth={1.5} className={resetting ? "animate-spin motion-reduce:animate-none" : ""} />
          <span className="hidden sm:inline">reset table</span>
        </button>
      </div>
    </header>
  );
}
