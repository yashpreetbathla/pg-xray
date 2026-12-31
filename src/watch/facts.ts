import raw from "./facts.json";
import duoRaw from "./duo.json";
import type { EntryV, PageV } from "./page";
import type { DuoStep } from "./PlanSketch";
import type { PlanNode, SignPage, TreePath } from "./probe";
import type { QUERIES } from "./steps";

type View = { page: PageV; indexes: Record<string, EntryV[]> };
type Step = { sql: string; bytes: number; notes: string[]; before: View; after: View };

/** Recorded from a real Postgres by studio/facts.mjs, so nothing in the films is made up. */
export const facts = raw as unknown as { insert: Step; hot: Step; email: Step; vacuum: Step; cost: { sql: string; bytes: number }[]; freeze: Step; tree: TreePath; plans: Record<keyof typeof QUERIES, PlanNode>; sizes: { pages: number; dead: number }[]; signs: { root: SignPage; middle: SignPage; leaf: SignPage }; explain: Record<"byId" | "byName" | "ran", string[]> };

/** Two real connections, recorded by studio/duo.mjs. */
export const duo = duoRaw as unknown as Record<"wait" | "deadlock" | "committed" | "repeatable" | "oldquery" | "standby" | "logical" | "call" | "team", DuoStep[]>;
