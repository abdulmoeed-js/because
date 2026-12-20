import type { Transition, Variants } from "motion/react";

/** Shared motion tokens. Keep motion short and never block taps. */
export const spring: Transition = { type: "spring", stiffness: 420, damping: 32, mass: 0.8 };
export const springSoft: Transition = { type: "spring", stiffness: 260, damping: 26 };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: springSoft },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

export const listStagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

export const pop: Variants = {
  hidden: { scale: 0.6, opacity: 0 },
  show: { scale: 1, opacity: 1, transition: { type: "spring", stiffness: 500, damping: 18 } },
};

/** Press feedback for any tappable element. */
export const tap = { whileTap: { scale: 0.96 }, transition: spring };
