"use client";

import { motion } from "motion/react";
import { springSoft } from "@/lib/motion";
import { proofTypeHint, type ProofType } from "@/lib/types";

/** Wins per kind of impact, as labelled bars. One colour: the label says which kind, the length says how many. */
export function KindBars({ kinds, other }: { kinds: { type: ProofType; label: string; n: number }[]; other: number }) {
  // At least 5, so one win of each kind doesn't draw a wall of full bars.
  const max = Math.max(...kinds.map((k) => k.n), 5);
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {kinds.map((k) => (
          <li key={k.type} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[15px] font-semibold text-ink">{k.label} <span className="hidden text-[13px] font-normal text-ink-600 tablet:inline">· {proofTypeHint[k.type]}</span></span>
              <span className="flex-none text-[15px] text-ink-600 tabular">{k.n} {k.n === 1 ? "win" : "wins"}</span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-page">
              <motion.div className="h-full rounded-full bg-accent-strong" initial={{ width: 0 }} animate={{ width: `${(k.n / max) * 100}%` }} transition={springSoft} />
            </div>
          </li>
        ))}
      </ul>
      {other > 0 && <p className="text-[13px] text-ink-600">{other} more {other === 1 ? "win has" : "wins have"} no kind yet. Add proof or what changed, and we label it for you.</p>}
    </div>
  );
}
