import type { ReactNode } from "react";

type Props = {
  path: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
};

/** Flat terminal window: rule-strong border, three square dots, mono path. */
export function Terminal({ path, right, children, className = "", bodyClassName = "" }: Props) {
  return (
    <section className={`relative border border-rule-strong bg-ground ${className}`}>
      <header className="flex h-8 items-center gap-3 border-b border-rule-strong px-3">
        <span className="flex gap-1.5" aria-hidden>
          <i className="block h-2 w-2 bg-rule-strong" />
          <i className="block h-2 w-2 bg-rule-strong" />
          <i className="block h-2 w-2 bg-rule-strong" />
        </span>
        <span className="truncate font-mono text-[11px] text-faint">{path}</span>
        {right ? <span className="ml-auto flex items-center gap-3">{right}</span> : null}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function SectionHead({ title, meta }: { title: ReactNode; meta?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-[18px] leading-none">{title}</h2>
      {meta ? <div className="font-mono text-[11px] text-faint">{meta}</div> : null}
    </div>
  );
}
