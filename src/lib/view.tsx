import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/** Simple (default) hides low-level detail so a lesson's point stands out; Detailed shows everything. */
export type ViewMode = "simple" | "detailed";

const KEY = "pg-xray:view";
const read = (): ViewMode => {
  try {
    return localStorage.getItem(KEY) === "detailed" ? "detailed" : "simple";
  } catch {
    return "simple";
  }
};

const Ctx = createContext<{ view: ViewMode; setView: (v: ViewMode) => void }>({ view: "simple", setView: () => {} });

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, set] = useState<ViewMode>(read);
  useEffect(() => {
    document.documentElement.dataset.view = view;
  }, [view]);
  const setView = (v: ViewMode) => {
    set(v);
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* ignore */
    }
  };
  return <Ctx.Provider value={{ view, setView }}>{children}</Ctx.Provider>;
}

export const useView = () => useContext(Ctx);
export const useSimple = () => useContext(Ctx).view === "simple";
