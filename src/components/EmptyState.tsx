import { motion } from "framer-motion";
import { useReveal } from "@/lib/motion";
import { Terminal } from "./Terminal";

export function EmptyState({ error }: { error?: string | null }) {
  const reveal = useReveal();
  return (
    <div className="grid h-full place-items-center p-8">
      <motion.div {...reveal} className="w-full max-w-[560px]">
        <h1 className="mb-2 text-[32px] leading-none">Postgres isn't answering.</h1>
        <p className="mb-6 text-[14px] text-dim">
          PG X-Ray needs its local database and API. Start everything with one command, then this page connects on its own.
        </p>
        <Terminal path="~/pg-xray">
          <div className="space-y-1 bg-well px-4 py-4 font-mono text-[13px] leading-[22px]">
            <div>
              <span className="text-lemon/70">$ </span>
              <span className="text-bone">npm start</span>
            </div>
            <div className="text-faint">
              retrying every few seconds<span className="caret ml-1 inline-block h-3 w-1.5 translate-y-[2px] bg-faint" />
            </div>
          </div>
        </Terminal>
        {error ? <p className="mt-4 font-mono text-[11px] text-faint">last error: {error}</p> : null}
      </motion.div>
    </div>
  );
}
