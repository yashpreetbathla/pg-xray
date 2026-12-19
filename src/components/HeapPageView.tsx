import { tok, useTheme } from "@/lib/theme";
import { AnimatePresence, motion } from "framer-motion";
import type { HeapPage } from "@shared/types";
import type { SnapshotDiff } from "@/lib/diff";
import { EASE } from "@/lib/motion";
import { useStage } from "@/lib/stage";
import { useSimple } from "@/lib/view";
import { Dim } from "./Dim";
import { PageLegend, PageMap } from "./PageMap";
import { Section } from "./Section";
import { Term } from "./Term";
import { TupleGrid } from "./TupleGrid";

/** LSN chip that "ticks" (old value slides up, new slides in) when it changes */
function LsnChip({ lsn }: { lsn: string }) {
  const { instant } = useStage();
  return (
    <span className="chip overflow-hidden">
      <Term k="lsn">LSN</Term>
      <span className="relative inline-flex h-[18px] overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={lsn}
            className="text-bone tabular"
            initial={instant ? false : { y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: instant ? 0 : 0.45, ease: EASE, delay: instant ? 0 : 0.3 }}
          >
            {lsn}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

function VmBit({ on, label, termKey }: { on: boolean; label: string; termKey: string }) {
  useTheme();
  return (
    <span className="chip" title={`visibility map: ${label} = ${on}`}>
      <motion.i
        className="block h-2 w-2 border border-lemon"
        initial={false}
        animate={{ backgroundColor: on ? tok("lemon") : tok("ground", 0) }}
        transition={{ duration: 0.4, ease: EASE }}
      />
      <Term k={termKey}>{label}</Term>
    </span>
  );
}

type Props = {
  page: HeapPage;
  prevPage?: HeapPage;
  diff: SnapshotDiff | null;
  spotFor: (key: string) => boolean;
  spotMap: boolean;
  spotVm: boolean;
  /** region the guided focus is on ("" when none) */
  focusRegion?: string;
};

export function HeapPageView({ page, prevPage, diff, spotFor, spotMap, spotVm, focusRegion = "" }: Props) {
  const { instant, seq } = useStage();
  const simple = useSimple();
  const tupleBeat = focusRegion.startsWith("tuple");
  const mapBeat = focusRegion.startsWith("pagemap");
  const vmBeat = focusRegion === "vm";
  const live = page.items.filter((i) => i.lpFlag === "normal" && i.visible).length;
  return (
    <Dim on={tupleBeat || mapBeat || vmBeat}>
    <Section
      id={`heap-${page.blkno}`}
      title="The page on disk"
      tech={`heap page ${page.blkno}`}
      meta={`${page.items.length} line pointers · ${live} visible`}
    >
      {simple && !vmBeat && !page.allVisible && !page.allFrozen ? null : (
      <Dim on={vmBeat} className="mb-4 flex flex-wrap items-center gap-1.5">
        {simple ? null : (
          <>
            <LsnChip lsn={page.lsn} />
            <span className="chip">
              <Term k="lowerUpper">lower/upper</Term> <span className="text-bone tabular">{page.lower}/{page.upper}</span>
            </span>
          </>
        )}
        {simple ? null : (
          <span className="chip">
            free <span className="text-bone tabular">{page.freeBytes} B</span>
          </span>
        )}
        <span className={`inline-flex gap-1.5 ${spotVm ? "spotlight-outline" : ""}`} key={spotVm ? `vm-${seq}` : "vm"}>
          <VmBit on={page.allVisible} label="all-visible" termKey="allVisible" />
          <VmBit on={page.allFrozen} label="all-frozen" termKey="freeze" />
        </span>
        {simple ? null : (
          <span className="ml-auto font-mono text-[10.5px] text-faint">
            <Term k="vm">visibility map</Term>
          </span>
        )}
      </Dim>
      )}
      <Dim on={mapBeat || tupleBeat}>
      <div id={`pagemap-${page.blkno}`} className={`mb-2 ${spotMap ? "spotlight-outline" : ""}`} key={spotMap ? `pm-${seq}` : "pm"}>
        <PageMap key={instant ? `i-${seq}` : "anim"} page={page} prevPage={prevPage} diff={diff} />
      </div>
      </Dim>
      <Dim on={false} className="mb-5">
        <PageLegend />
      </Dim>
      <Dim on={tupleBeat}>
        <TupleGrid page={page} diff={diff} spotFor={spotFor} />
      </Dim>
    </Section>
    </Dim>
  );
}
