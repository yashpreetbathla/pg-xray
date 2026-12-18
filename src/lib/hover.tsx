import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/**
 * Shared hover state, keyed by heap TID "blk,off".
 * PageMap tuple blocks, line-pointer slices, tuple cards and index entries all
 * read & write the same key, so hovering any one lights up the rest.
 * `anchor` is the DOM element that started the hover (used to draw the
 * index-entry → tuple-card link line).
 */
type HoverCtx = {
  tid: string | null;
  anchor: HTMLElement | null;
  setTid: (tid: string | null, anchor?: HTMLElement | null) => void;
};

const Ctx = createContext<HoverCtx>({ tid: null, anchor: null, setTid: () => {} });

export function HoverProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ tid: string | null; anchor: HTMLElement | null }>({ tid: null, anchor: null });
  const value = useMemo<HoverCtx>(
    () => ({ ...state, setTid: (tid, anchor = null) => setState({ tid, anchor: tid ? anchor : null }) }),
    [state],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useHover = () => useContext(Ctx);

/** id of the tuple card for a tid, used to draw link lines */
export const cardDomId = (tid: string) => `card-${tid.replace(",", "-")}`;
