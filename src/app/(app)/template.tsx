"use client";

import { motion } from "motion/react";

/** Every screen fades and rises in on navigation. MotionConfig turns this off for reduced motion. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}>
      {children}
    </motion.div>
  );
}
