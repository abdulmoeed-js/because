"use client";

import { useId } from "react";
import { motion } from "motion/react";
import clsx from "clsx";
import { spring } from "@/lib/motion";

/** Pick one of two to four short options. The pill slides to the picked one. */
export function Segmented<T extends string>({ label, options, value, onChange, className }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; className?: string }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={clsx("flex w-full rounded-full bg-page p-1 ring-[1.5px] ring-inset ring-outline tablet:w-fit", className)}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={clsx("relative min-h-11 flex-1 whitespace-nowrap rounded-full px-3 text-[15px] font-semibold transition-colors tablet:flex-none tablet:px-4", on ? "text-accent-strong" : "text-ink-600 hover:text-ink")}
          >
            {on && <motion.span layoutId={id} transition={spring} aria-hidden className="absolute inset-0 rounded-full bg-accent-soft" />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
