"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import clsx from "clsx";
import { spring } from "@/lib/motion";

/** Pill chip. Selected chips use the soft accent fill with accent ink. */
export function Chip({
  selected = false,
  className,
  ...props
}: HTMLMotionProps<"button"> & { selected?: boolean }) {
  return (
    <motion.button
      type="button"
      layout
      whileTap={{ scale: 0.94 }}
      transition={spring}
      aria-pressed={selected}
      className={clsx(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors",
        selected ? "bg-accent-soft font-semibold text-accent-ink" : "bg-chip text-ink-600 hover:bg-accent-soft hover:text-accent-ink",
        className,
      )}
      {...props}
    />
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={clsx("rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-ink", className)}>
      {children}
    </span>
  );
}
