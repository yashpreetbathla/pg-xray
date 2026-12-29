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

const REPO_URL = "https://github.com/yashpreetbathla/pg-xray";

function GitHubLink() {
  return (
    <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn-secondary" aria-label="View source on GitHub" title="View source on GitHub">
      <svg viewBox="0 0 16 16" width={13} height={13} fill="currentColor" aria-hidden>
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
      </svg>
      <span className="hidden lg:inline">GitHub</span>
    </a>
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
        <a href="#learn" className="ml-2 shrink-0 text-[13px] text-dim underline decoration-rule-strong underline-offset-4 transition-colors hover:text-bone">
          Learn
        </a>
        <a href="#insert" className="ml-2 shrink-0 text-[13px] text-dim underline decoration-rule-strong underline-offset-4 transition-colors hover:text-bone">
          Journeys
        </a>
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
        <GitHubLink />
        <ThemeButton />
        <button type="button" className="btn-secondary" onClick={onReset} disabled={resetting || !online} aria-label="reset table" title="reset table">
          <RotateCcw size={13} strokeWidth={1.5} className={resetting ? "animate-spin motion-reduce:animate-none" : ""} />
          <span className="hidden sm:inline">reset table</span>
        </button>
      </div>
    </header>
  );
}
