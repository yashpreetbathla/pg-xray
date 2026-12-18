import { useReducedMotion } from "framer-motion";

/** tesser-style easing: fast out, long settle */
export const EASE = [0.23, 1, 0.32, 1] as const;

/** 14px rise + fade, 640ms. With reduced motion: instant, no movement. */
export function useReveal(delay = 0) {
  const reduce = useReducedMotion();
  return {
    initial: reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: reduce ? { duration: 0 } : { duration: 0.64, ease: EASE, delay },
  };
}
