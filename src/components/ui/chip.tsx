"use client";

import { AnimatePresence, motion, type HTMLMotionProps } from "motion/react";
import { Check } from "lucide-react";
import clsx from "clsx";
import { spring } from "@/lib/motion";

/** Pill chip. Selected chips use the accent fill with accent ink. */
export function Chip({
  selected = false,
  className,
  children,
  ...props
}: HTMLMotionProps<"button"> & { selected?: boolean }) {
  return (
    <motion.button
      type="button"
      layout
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      transition={spring}
      aria-pressed={selected}
      className={clsx(
        "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[15px] transition-colors duration-200",
        selected ? "bg-accent font-semibold text-accent-ink" : "bg-chip text-ink-600 hover:bg-accent-soft hover:text-accent-ink",
        className,
      )}
      {...props}
    >
      <AnimatePresence initial={false}>
        {selected && (
          <motion.span
            key="check"
            aria-hidden
            initial={{ width: 0, opacity: 0, scale: 0.4 }}
            animate={{ width: 14, opacity: 1, scale: 1 }}
            exit={{ width: 0, opacity: 0, scale: 0.4 }}
            transition={spring}
            className="-mr-0.5 flex flex-none items-center overflow-hidden"
          >
            <Check className="size-3.5 flex-none" strokeWidth={2.75} />
          </motion.span>
        )}
      </AnimatePresence>
      {children as React.ReactNode}
    </motion.button>
  );
}

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={clsx("rounded-full bg-accent-soft px-2.5 py-1 text-[13px] font-semibold text-accent-ink", className)}>
      {children}
    </span>
  );
}
