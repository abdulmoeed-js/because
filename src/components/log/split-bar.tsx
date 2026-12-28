"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ListPlus } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { spring } from "@/lib/motion";

/** "Looks like 3 wins": pick which to keep and add them as separate entries in one tap. */
export function SplitBar({ parts, onAdd, onKeep }: { parts: string[]; onAdd: (picked: string[]) => void; onKeep: () => void }) {
  const [off, setOff] = useState<number[]>([]);
  const picked = parts.filter((_, i) => !off.includes(i));
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={spring}
      className="overflow-hidden"
    >
      <div role="region" aria-label="Split into separate wins" className="flex flex-col gap-3 rounded-[18px] border-[1.5px] border-accent bg-accent-soft p-3.5">
        <p className="flex items-center gap-2 text-[15px] font-semibold text-accent-ink">
          <ListPlus className="size-4" strokeWidth={2} aria-hidden /> Looks like {parts.length} wins. Add them separately?
        </p>
        <ul className="flex flex-col gap-1.5">
          <AnimatePresence initial>
            {parts.map((p, i) => {
              const on = !off.includes(i);
              return (
                <motion.li key={p + i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0, transition: { ...spring, delay: i * 0.05 } }} className="list-none">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setOff((o) => (on ? [...o, i] : o.filter((x) => x !== i)))}
                    className={clsx(
                      "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[15px] transition-colors",
                      on ? "bg-page text-ink" : "text-ink-600 line-through decoration-ink-400 hover:bg-page/60",
                    )}
                  >
                    <span className={clsx("flex size-5 flex-none items-center justify-center rounded-md border-[1.5px] transition-colors", on ? "border-accent-strong bg-accent-strong text-white" : "border-ink-400")}>
                      {on && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                    </span>
                    <span dir="auto" className="min-w-0">{p}</span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-11 px-4 text-[15px]" disabled={!picked.length} onClick={() => onAdd(picked)}>
            Add {picked.length} {picked.length === 1 ? "win" : "wins"}
          </Button>
          <Button type="button" variant="ghost" className="h-11 px-4 text-[15px]" onClick={onKeep}>Keep as one</Button>
        </div>
      </div>
    </motion.div>
  );
}
