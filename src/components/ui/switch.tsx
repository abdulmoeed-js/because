"use client";

import { motion } from "motion/react";
import clsx from "clsx";
import { spring } from "@/lib/motion";

/** On or off. The label is read out, not shown, so put the same words beside it. */
export function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onToggle} className="-m-2 flex flex-none p-2">
      <span className={clsx("relative h-7 w-12 rounded-full transition-colors", on ? "bg-accent-strong" : "bg-track")}>
        <motion.span className="absolute top-1 size-5 rounded-full bg-white shadow" initial={false} animate={{ left: on ? 24 : 4 }} transition={spring} />
      </span>
    </button>
  );
}
