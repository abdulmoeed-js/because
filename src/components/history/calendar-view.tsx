"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";
import { EntryRow } from "@/components/log/entry-row";
import { dayKey } from "@/lib/days";
import { workDay } from "@/lib/work-time";
import { spring } from "@/lib/motion";
import type { Entry } from "@/lib/types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Month calendar: each day shows how many wins you logged. Tap a day to see them below. */
export function CalendarView({ entries, now, onFixResult, initialDay = null, filtered = false }: { entries: Entry[]; now: number; onFixResult: (e: Entry) => void; initialDay?: string | null; filtered?: boolean }) {
  const today = new Date(now);
  const [month, setMonth] = useState(() => {
    const d = initialDay ? new Date(`${initialDay}T12:00:00`) : today;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [picked, setPicked] = useState<string | null>(initialDay);
  const [dir, setDir] = useState(0);

  // Arriving from "Go to date": bring that day's wins into view, not just the month.
  const list = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!initialDay) return;
    const t = setTimeout(() => list.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 350);
    return () => clearTimeout(t);
  }, [initialDay]);

  const counts = new Map<string, Entry[]>();
  for (const e of entries) {
    const k = workDay(e);
    counts.set(k, [...(counts.get(k) ?? []), e]);
  }
  const lead = (month.getDay() + 6) % 7;
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + daysIn) / 7) * 7 }, (_, i) => {
    const d = i - lead + 1;
    return d >= 1 && d <= daysIn ? new Date(month.getFullYear(), month.getMonth(), d) : null;
  });
  const monthTotal = cells.reduce((n, d) => n + (d ? counts.get(dayKey(d))?.length ?? 0 : 0), 0);
  const todayKey = dayKey(today);
  const pickedEntries = picked ? counts.get(picked) ?? [] : [];

  function shift(n: number) {
    setDir(n);
    setPicked(null);
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold text-ink">
          {month.toLocaleDateString("en", { month: "long", year: "numeric" })}
          <span className="ml-2 text-[14px] font-medium text-ink-600 tabular">· {monthTotal} {monthTotal === 1 ? "win" : "wins"}</span>
        </h2>
        <div className="flex items-center gap-1 rounded-full bg-page p-1 shadow-[var(--shadow-float)]">
          <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="flex size-10 items-center justify-center rounded-full text-accent-strong transition-colors hover:bg-accent-soft"><ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden /></button>
          <button type="button" aria-label="Next month" onClick={() => shift(1)} className="flex size-10 items-center justify-center rounded-full text-accent-strong transition-colors hover:bg-accent-soft"><ChevronRight className="size-5" strokeWidth={1.75} aria-hidden /></button>
        </div>
      </div>

      <div className="overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={month.toISOString()}
            custom={dir}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -40 }}
            transition={spring}
            role="group"
            aria-label={month.toLocaleDateString("en", { month: "long", year: "numeric" })}
            className="grid grid-cols-7 gap-1.5"
          >
            {WEEKDAYS.map((w) => (
              <div key={w} aria-hidden className="pb-1 text-center text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-600">{w.slice(0, 1)}<span className="hidden tablet:inline">{w.slice(1)}</span></div>
            ))}
            {cells.map((d, i) => {
              if (!d) return <div key={i} aria-hidden />;
              const k = dayKey(d);
              const n = counts.get(k)?.length ?? 0;
              const active = picked === k;
              return (
                <motion.button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${d.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}: ${n} ${n === 1 ? "win" : "wins"}`}
                  onClick={() => setPicked(active ? null : k)}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  className={clsx(
                    "relative flex aspect-square min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[14px] font-semibold tabular transition-colors tablet:aspect-[4/3] desktop:aspect-[16/9]",
                    active ? "bg-accent-strong text-white shadow-[0_8px_20px_rgba(75,42,156,0.3)]" : n >= 3 ? "bg-accent text-accent-ink" : n ? "bg-accent-soft text-accent-ink hover:bg-accent/70" : "bg-chip/60 text-ink-600 hover:bg-chip",
                    k === todayKey && !active && "ring-2 ring-accent-strong",
                  )}
                >
                  {d.getDate()}
                  {n > 0 && <span className={clsx("rounded-full px-1.5 text-[13px] font-bold leading-tight", active ? "bg-white/25" : "bg-page/70")}>{n}</span>}
                </motion.button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {picked && (
          <motion.section ref={list} key={picked} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden" aria-label="Wins that day">
            <h3 className="pb-1 text-[13px] font-semibold uppercase tracking-[0.04em] text-accent-strong">
              {new Date(picked + "T12:00:00").toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}
            </h3>
            {pickedEntries.length ? (
              <ul className="flex flex-col gap-2">
                {pickedEntries.map((e, i) => <EntryRow key={e.id} index={i} entry={e} onFixResult={onFixResult} />)}
              </ul>
            ) : (
              <p className="py-2 text-[15px] text-ink-600">{filtered ? "No wins that day match your filters." : "No wins that day."}</p>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
