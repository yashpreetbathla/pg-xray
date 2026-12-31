import { useLayoutEffect, useRef } from "react";
import { tip } from "@/lib/tips";
import { Terminal } from "./Terminal";

type Props = {
  sql: string;
  onChange: (sql: string) => void;
  onRun: () => void;
  running: boolean;
  disabled: boolean;
  error?: string | null;
  meta?: string | null;
};

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function Console({ sql, onChange, onRun, running, disabled, error, meta }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // auto-grow
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.max(el.scrollHeight, 88)}px`;
  }, [sql]);

  return (
    <Terminal
      path="~/xray/console"
      right={meta ? <span className="font-mono text-[11px] text-faint">{meta}</span> : null}
    >
      {running ? (
        <div className="absolute inset-x-0 top-8 h-px overflow-hidden" aria-hidden>
          <div className="sweep h-px w-1/4 bg-lemon" />
        </div>
      ) : null}
      <div className="flex bg-well">
        <div aria-hidden className="select-none py-3 pl-3 pr-2 font-mono text-[13px] leading-[20px] text-lemon/70">
          $
        </div>
        <label htmlFor="sql" className="sr-only">
          SQL statement
        </label>
        <textarea
          id="sql"
          ref={ref}
          value={sql}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              if (!disabled && !running) onRun();
            }
          }}
          placeholder="UPDATE users SET score = score + 1 WHERE id = 3;"
          className="block w-full resize-none overflow-hidden bg-transparent py-3 pr-3 font-mono text-[13px] leading-[20px] text-bone caret-lemon outline-none placeholder:text-faint/60 focus-visible:outline-none"
        />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-rule-strong px-3 py-2.5">
        <span className="font-mono text-[11px] text-faint">
          {isMac ? "⌘" : "ctrl"} + enter to run · one or more statements
        </span>
        <button
          id="run-button"
          type="button"
          onClick={onRun}
          disabled={disabled || running || !sql.trim()}
          className="inline-flex h-10 items-center gap-2 bg-lemon px-4 text-[14px] font-medium text-ground transition-opacity duration-200 ease-out hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {running ? "Running…" : "Run"}
          <span className="font-mono text-[12px] opacity-60">{isMac ? "⌘↵" : "^↵"}</span>
        </button>
      </div>
      {error ? (
        <div role="alert" className="flex gap-3 border-t border-rule-strong bg-well px-3 py-2.5 font-mono text-[12px] leading-[18px]">
          <span className="shrink-0 text-faint">postgres said</span>
          <span className="min-w-0 text-bone/90">
            {error}
            {tip(error, sql) ? <span className="mt-1.5 block text-lemon/90">{tip(error, sql)}</span> : null}
          </span>
        </div>
      ) : null}
    </Terminal>
  );
}
