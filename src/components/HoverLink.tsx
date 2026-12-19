import { tok, useTheme } from "@/lib/theme";
import { useSimple } from "@/lib/view";
import { useLayoutEffect, useState } from "react";
import { motion } from "framer-motion";
import { cardDomId, useHover } from "@/lib/hover";
import { EASE } from "@/lib/motion";

/**
 * When an index entry (or link chip) is hovered, draw a lemon line from it to
 * the tuple card it points to. Fixed overlay, pointer-events: none.
 */
export function HoverLink() {
  useTheme();
  const simple = useSimple();
  const { tid, anchor } = useHover();
  const [line, setLine] = useState<{ d: string; x2: number; y2: number } | null>(null);

  useLayoutEffect(() => {
    if (!tid || !anchor) return setLine(null);
    const card = document.getElementById(cardDomId(tid));
    if (!card || card.contains(anchor)) return setLine(null);
    const a = anchor.getBoundingClientRect();
    const b = card.getBoundingClientRect();
    if (b.bottom < 0 || b.top > window.innerHeight) return setLine(null);
    const x1 = a.left + a.width / 2;
    const y1 = a.top;
    const x2 = b.left + Math.min(b.width / 2, 40);
    const y2 = b.bottom;
    const above = y2 < y1;
    const my = above ? (y1 + y2) / 2 : Math.min(y1, y2) - 30;
    setLine({ d: `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${above ? y2 : b.top}`, x2, y2: above ? y2 : b.top });
  }, [tid, anchor]);

  // Simple view: no flying lines; the target card's outline is enough.
  if (!line || simple) return null;
  return (
    <svg className="pointer-events-none fixed inset-0 z-50 h-screen w-screen" aria-hidden>
      <motion.path
        key={line.d}
        d={line.d}
        fill="none"
        stroke={tok("lemon")}
        strokeWidth={1}
        initial={{ pathLength: 0, opacity: 0.2 }}
        animate={{ pathLength: 1, opacity: 0.9 }}
        transition={{ duration: 0.35, ease: EASE }}
      />
      <rect x={line.x2 - 2.5} y={line.y2 - 2.5} width={5} height={5} fill={tok("lemon")} />
    </svg>
  );
}
