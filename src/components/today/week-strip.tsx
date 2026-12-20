"use client";

import { motion } from "motion/react";
import clsx from "clsx";
import { addDays, dayKey } from "@/lib/days";
import { spring } from "@/lib/motion";

/** Seven day tiles for this week. Each shows how many wins you logged; tap one to see only that day. */
export function WeekStrip({
  weekStart,
  today,
  counts,
  selected,
  onSelect,
}: {
  weekStart: Date;
  today: string;
  counts: Record<string, number>;
  selected: string | null;
  onSelect: (key: string | null) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  return (
    <div role="group" aria-label="This week by day" className="grid grid-cols-7 gap-1.5 tablet:gap-2">
      {days.map((d, i) => {
        const key = dayKey(d);
        const n = counts[key] ?? 0;
        const isToday = key === today;
        const future = key > today;
        const active = selected === key;
        return (
          <motion.button
            key={key}
            type="button"
            disabled={future}
            aria-pressed={active}
            aria-label={`${d.toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" })}: ${n} ${n === 1 ? "win" : "wins"}`}
            onClick={() => onSelect(active ? null : key)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.03 } }}
            whileHover={future ? undefined : { y: -2 }}
            whileTap={future ? undefined : { scale: 0.94 }}
            className={clsx(
              "relative flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 transition-colors",
              active ? "bg-accent-strong text-white shadow-[0_8px_20px_rgba(75,42,156,0.3)]" : isToday ? "bg-accent text-accent-ink" : n ? "bg-accent-soft text-accent-ink hover:bg-accent/60" : "bg-chip text-ink-600 hover:bg-accent-soft",
              future && "opacity-50",
            )}
          >
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">{d.toLocaleDateString("en", { weekday: "narrow" })}</span>
            <span className="text-[17px] font-bold leading-none tabular">{d.getDate()}</span>
            <span className="flex h-1.5 items-center gap-0.5" aria-hidden>
              {Array.from({ length: Math.min(n, 4) }, (_, j) => (
                <motion.span key={j} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...spring, delay: 0.2 + j * 0.05 }} className={clsx("size-1.5 rounded-full", active ? "bg-white" : "bg-accent-strong")} />
              ))}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
