"use client";

import { AnimatePresence, motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { spring } from "@/lib/motion";

/** Horizontally scrolling tap-to-complete chips under a field. */
export function Suggestions({
  items,
  onPick,
  label,
}: {
  items: string[];
  onPick: (text: string) => void;
  label: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {items.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={spring}
          className="-mx-4 overflow-hidden"
        >
          <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto px-4 pb-1 pt-1 [scrollbar-width:none]">
            <Sparkles className="mt-2 size-4 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden />
            {items.map((s, i) => (
              <motion.button
                key={s}
                type="button"
                // Keep focus in the field so typing can continue after a tap.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onPick(s)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.03 } }}
                whileTap={{ scale: 0.94 }}
                className="min-h-11 flex-none whitespace-nowrap rounded-full bg-accent-soft px-3.5 text-[15px] font-medium text-accent-ink hover:bg-accent"
              >
                {s.trim()}
                {s.endsWith(" ") ? "…" : ""}
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
