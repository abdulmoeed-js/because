"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";
import { DateJump } from "@/components/ui/date-jump";
import { startOfWeek } from "@/lib/entry-store";
import { addDays, dayKey } from "@/lib/days";
import { weekTitle } from "@/lib/history";
import { spring } from "@/lib/motion";

/**
 * Seven days, with a tint and a dot on days that have wins. Used on Today and in Hours, so picking a day works the same in both.
 * Hours also passes onWeek and onJump, which adds arrows for other weeks and a jump to any date.
 */
export function WeekPicker({
  weekStart,
  today,
  counts,
  selected,
  onSelect,
  onWeek,
  onJump,
  future = false,
}: {
  weekStart: Date;
  today: string;
  counts: Record<string, number>;
  selected: string | null;
  onSelect: (key: string) => void;
  onWeek?: (monday: Date) => void;
  onJump?: (key: string) => void;
  /** Allow days that haven't happened yet (Hours lets you plan ahead). */
  future?: boolean;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const thisMonday = startOfWeek(new Date(`${today}T12:00:00`));
  const current = dayKey(weekStart) === dayKey(thisMonday);
  const total = days.reduce((n, d) => n + (counts[dayKey(d)] ?? 0), 0);
  const arrow = "flex size-11 flex-none items-center justify-center rounded-full text-accent-strong transition-colors hover:bg-accent-soft disabled:pointer-events-none disabled:opacity-30";

  return (
    <section aria-label="Pick a day" className="flex flex-col gap-2">
      {onWeek && onJump && <div className="flex items-center gap-1">
        <button type="button" aria-label="Previous week" onClick={() => onWeek(addDays(weekStart, -7))} className={clsx(arrow, "-ml-2.5")}>
          <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
        <p aria-live="polite" className="min-w-0 truncate text-[15px] font-semibold text-ink">
          {current ? "This week" : weekTitle(weekStart)}
          <span className="ml-1.5 font-medium text-ink-600 tabular">· {total} {total === 1 ? "win" : "wins"}</span>
        </p>
        <button type="button" aria-label="Next week" disabled={current && !future} onClick={() => onWeek(addDays(weekStart, 7))} className={arrow}>
          <ChevronRight className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
        <span className="flex-1" />
        {!current && (
          <motion.button type="button" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} onClick={() => onJump(today)} className="min-h-11 flex-none rounded-full px-3 text-[15px] font-semibold text-accent-strong hover:bg-accent-soft">
            Today
          </motion.button>
        )}
        <DateJump max={future ? undefined : today} onPick={onJump} />
      </div>}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={dayKey(weekStart)}
          role="group"
          aria-label={current ? "This week by day" : `${weekTitle(weekStart)} by day`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={spring}
          className="grid grid-cols-7 gap-1.5 tablet:gap-2"
        >
          {days.map((d) => {
            const key = dayKey(d);
            const n = counts[key] ?? 0;
            const isToday = key === today;
            const off = key > today && !future;
            const active = selected === key;
            const ring = active || (isToday && !selected);
            return (
              <motion.button
                key={key}
                type="button"
                disabled={off}
                aria-pressed={active}
                aria-current={isToday ? "date" : undefined}
                aria-label={`${d.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}: ${n} ${n === 1 ? "win" : "wins"}`}
                onClick={() => onSelect(key)}
                whileHover={off ? undefined : { y: -2 }}
                whileTap={off ? undefined : { scale: 0.94 }}
                className={clsx(
                  "flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 transition-colors",
                  n ? "bg-accent-soft text-accent-ink hover:bg-pressed" : "text-ink-600 hover:bg-accent-soft",
                  ring && "ring-2 ring-inset ring-accent-strong",
                  isToday && "text-accent-strong",
                  off && "opacity-45",
                )}
              >
                <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">{d.toLocaleDateString("en", { weekday: "narrow" })}</span>
                <span className="text-[17px] font-bold leading-tight tabular">{d.getDate()}</span>
                <span aria-hidden className="flex h-2 items-center">
                  {n > 0 && <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={spring} className={"size-1.5 rounded-full bg-accent-strong"} />}
                </span>
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
