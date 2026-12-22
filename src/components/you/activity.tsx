"use client";

import { useState } from "react";
import { motion } from "motion/react";
import clsx from "clsx";
import { springSoft } from "@/lib/motion";
import { weekTitle } from "@/lib/history";

/** Wins per week for the last 12 weeks. Point at, tap or tab to a bar to read that week. */
export function Activity({ weeks }: { weeks: { start: Date; n: number }[] }) {
  const last = weeks.length - 1;
  const [at, setAt] = useState(last);
  const max = Math.max(...weeks.map((w) => w.n), 1);
  const w = weeks[at] ?? weeks[last];
  const words = (n: number) => (n === 0 ? "no wins saved" : `${n} ${n === 1 ? "win" : "wins"}`);
  return (
    <div className="flex flex-col gap-3">
      <p aria-hidden className="text-[14px] text-ink-600 tabular"><b className="font-semibold text-ink">{at === last ? "This week" : weekTitle(w.start)}</b> · {words(w.n)}</p>
      <ul className="flex h-32 items-end" onPointerLeave={() => setAt(last)}>
        {weeks.map((x, i) => (
          <li key={x.start.toISOString()} className="h-full flex-1">
            <button
              type="button"
              aria-label={`${i === last ? "This week" : weekTitle(x.start)}: ${words(x.n)}`}
              onPointerEnter={() => setAt(i)}
              onFocus={() => setAt(i)}
              onClick={() => setAt(i)}
              className="flex h-full w-full items-end justify-center rounded-lg px-px"
            >
              <motion.span
                aria-hidden
                initial={{ height: 0 }}
                animate={{ height: x.n ? `${Math.max(8, (x.n / max) * 100)}%` : 4 }}
                transition={{ ...springSoft, delay: i * 0.02 }}
                className={clsx("block w-full max-w-6 transition-colors", x.n ? "rounded-t-[4px]" : "rounded-full", !x.n ? "bg-pressed" : i === at ? "bg-accent-strong" : "bg-[#9178D9]")}
              />
            </button>
          </li>
        ))}
      </ul>
      <div aria-hidden className="flex justify-between border-t border-line pt-1.5 text-[13px] text-ink-600">
        <span>{weeks[0].start.toLocaleDateString("en", { month: "short", day: "numeric" })}</span>
        <span>This week</span>
      </div>
    </div>
  );
}
