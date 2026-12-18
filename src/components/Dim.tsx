import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { EASE } from "@/lib/motion";
import { useStage } from "@/lib/stage";

/**
 * Fades its children back while a guided focus is running and this isn't the
 * thing being looked at. The focused one is marked so the app can scroll to it.
 */
export function Dim({
  on,
  children,
  className,
  level = 0.12,
}: {
  on: boolean;
  children: ReactNode;
  className?: string;
  level?: number;
}) {
  const { focusing } = useStage();
  const dim = focusing && !on;
  return (
    <motion.div
      data-focus-on={focusing && on ? "true" : undefined}
      className={className}
      initial={false}
      animate={{ opacity: dim ? level : 1 }}
      transition={{ duration: 0.55, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
