"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import clsx from "clsx";
import { PageHeader } from "@/components/shell/page-header";
import { SlotRow } from "@/components/hours/slot-row";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { useEntries } from "@/lib/entry-store";
import { SEGMENTS, hourLabel, useHourMarks } from "@/lib/hours-store";
import { dateKey, fromHHMM, type Slot } from "@/lib/shift-store";
import { useClock } from "@/lib/use-clock";
import type { Entry } from "@/lib/types";
import { spring } from "@/lib/motion";

type SegmentId = (typeof SEGMENTS)[number]["id"];

/**
 * Hours: the whole day, midnight to midnight, one row per hour. No shift to set up, so a late
 * night or a changed shift still has a place. Quiet parts of the day fold away; the current
 * hour and any hour with something logged stay open.
 */
export function HoursView() {
  const now = useClock();
  const entries = useEntries();
  const marks = useHourMarks();
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [toggled, setToggled] = useState<Partial<Record<SegmentId, boolean>>>({});
  const scrolled = useRef(false);

  const day = new Date(now || 0);
  day.setDate(day.getDate() + offset);
  const date = now ? dateKey(day) : "";
  const nowHour = now && offset === 0 ? new Date(now).getHours() : -1;

  // Jump to the current hour once, on first open of today.
  useEffect(() => {
    if (!now || scrolled.current || offset !== 0) return;
    scrolled.current = true;
    const el = document.getElementById(`hour-${new Date(now).getHours()}`);
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.8) {
      setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 350);
    }
  }, [now, offset]);

  if (!now) return <PageSkeleton />;

  const dayMarks = marks[date] ?? {};
  const byHour = new Map<number, Entry[]>();
  for (const e of entries) {
    let h: number | null = null;
    if (e.slot?.date === date) h = Math.floor(fromHHMM(e.slot.start) / 60) % 24;
    else if (!e.slot) {
      const at = new Date(e.loggedAt);
      if (dateKey(at) === date) h = at.getHours();
    }
    if (h !== null) byHour.set(h, [...(byHour.get(h) ?? []), e]);
  }
  const slots: Slot[] = Array.from({ length: 24 }, (_, h) => ({ index: h, start: h * 60, mins: 60, ...dayMarks[h] }));

  const loggedHours = [...byHour.keys()].sort((a, b) => a - b);
  const things = loggedHours.reduce((n, h) => n + (byHour.get(h)?.length ?? 0), 0);
  const span = loggedHours.length ? `${hourLabel(loggedHours[0])} – ${hourLabel(loggedHours[loggedHours.length - 1] + 1)}` : "";

  const busy = (seg: (typeof SEGMENTS)[number]) => slots.slice(seg.from, seg.to).some((s) => byHour.has(s.index) || s.kind || s.quiet);
  const nothingToday = SEGMENTS.every((s) => !busy(s));
  const defaultOpen = (seg: (typeof SEGMENTS)[number]) =>
    busy(seg) || (nowHour >= seg.from && nowHour < seg.to) || (nothingToday && nowHour < 0 && (seg.id === "morning" || seg.id === "afternoon"));
  const isOpen = (seg: (typeof SEGMENTS)[number]) => toggled[seg.id] ?? defaultOpen(seg);

  const dayLabel =
    offset === 0 ? "Today" : offset === -1 ? "Yesterday" : offset === 1 ? "Tomorrow" : day.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });

  function go(delta: number) {
    setOffset((o) => o + delta);
    setOpen(null);
    setToggled({});
  }

  function jump(h: number) {
    const seg = SEGMENTS.find((s) => h >= s.from && h < s.to)!;
    setToggled((t) => ({ ...t, [seg.id]: true }));
    setOpen(h);
    setTimeout(() => document.getElementById(`hour-${h}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 120);
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <PageHeader title="Hours" tabs="today" summary="Every hour, midnight to midnight. Log what you did when you did it." />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-full bg-page p-1 shadow-[var(--shadow-float)]">
          <button type="button" aria-label="Previous day" onClick={() => go(-1)} className="flex size-10 items-center justify-center rounded-full text-accent-strong transition-colors hover:bg-accent-soft">
            <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={date} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring} aria-live="polite" className="min-w-[104px] text-center text-sm font-semibold tabular">
              {dayLabel}
            </motion.span>
          </AnimatePresence>
          <button type="button" aria-label="Next day" onClick={() => go(1)} className="flex size-10 items-center justify-center rounded-full text-accent-strong transition-colors hover:bg-accent-soft">
            <ChevronRight className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        {offset !== 0 && (
          <button type="button" onClick={() => go(-offset)} className="min-h-10 rounded-full px-3 text-[14px] font-semibold text-accent-strong hover:bg-accent-soft">
            Back to today
          </button>
        )}
      </div>

      {/* Day at a glance: 24 cells, darker where more was logged. Tap one to jump to that hour. */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-accent p-4 text-accent-ink desktop:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-[17px] font-bold">
            <AnimatedNumber value={loggedHours.length} /> {loggedHours.length === 1 ? "hour" : "hours"} logged
            <span className="font-medium"> · <AnimatedNumber value={things} /> {things === 1 ? "thing" : "things"} done</span>
          </p>
          <p className="text-[13px] font-medium">{span ? `Active ${span}` : offset > 0 ? "Plan ahead or log later." : "Nothing logged yet."}</p>
        </div>
        <div role="group" aria-label="Jump to an hour" className="grid grid-cols-8 gap-x-1 gap-y-6 pb-5 tablet:grid-cols-24 tablet:gap-y-1">
          {slots.map((s) => {
            const n = byHour.get(s.index)?.length ?? 0;
            return (
              <motion.button
                key={s.index}
                type="button"
                onClick={() => jump(s.index)}
                aria-label={`${hourLabel(s.index)}: ${n} logged`}
                title={`${hourLabel(s.index)} · ${n} logged`}
                initial={{ opacity: 0, scaleY: 0.3 }}
                animate={{ opacity: 1, scaleY: 1, transition: { ...spring, delay: s.index * 0.012 } }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.9 }}
                className={clsx(
                  "relative h-9 rounded-md transition-colors",
                  n >= 3 ? "bg-accent-ink" : n === 2 ? "bg-accent-strong" : n === 1 ? "bg-accent-strong/60" : s.quiet || s.kind === "break" ? "bg-page/40" : "bg-page/70 hover:bg-page",
                  s.index === nowHour && "ring-2 ring-accent-ink ring-offset-2 ring-offset-accent",
                )}
              >
                {s.index === nowHour && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-md ring-2 ring-accent-ink motion-safe:animate-ping" />}
                {s.index % 8 === 0 && <span aria-hidden className="pointer-events-none absolute -bottom-5 left-0 whitespace-nowrap text-[13px] font-semibold text-accent-ink/80 tablet:hidden">{hourLabel(s.index)}</span>}
                {s.index % 6 === 0 && <span aria-hidden className="pointer-events-none absolute -bottom-5 left-0 hidden whitespace-nowrap text-[13px] font-semibold text-accent-ink/80 tablet:block">{hourLabel(s.index)}</span>}
              </motion.button>
            );
          })}
        </div>

      </div>

      <div className="flex flex-col gap-3">
        {SEGMENTS.map((seg) => {
          const segSlots = slots.slice(seg.from, seg.to);
          const count = segSlots.reduce((n, s) => n + (byHour.get(s.index)?.length ?? 0), 0);
          const opened = isOpen(seg);
          const hasNow = nowHour >= seg.from && nowHour < seg.to;
          return (
            <section key={seg.id} aria-label={seg.label}>
              <button
                type="button"
                aria-expanded={opened}
                onClick={() => setToggled((t) => ({ ...t, [seg.id]: !opened }))}
                className="group sticky top-16 z-10 flex min-h-11 w-full items-center gap-2 rounded-full bg-page/85 px-1 py-1.5 text-left backdrop-blur"
              >
                <ChevronDown className={clsx("size-4 text-accent-strong transition-transform duration-200", !opened && "-rotate-90")} strokeWidth={2} aria-hidden />
                <span className="text-[15px] font-semibold text-ink">{seg.label}</span>
                <span className="text-[13px] text-ink-600 tabular">{hourLabel(seg.from)} – {hourLabel(seg.to)}</span>
                {hasNow && <span className="rounded-full bg-accent-strong px-2 py-0.5 text-[13px] font-semibold text-white">Now</span>}
                <span className="flex-1" />
                <span className={clsx("rounded-full px-2.5 py-1 text-[13px] font-semibold tabular transition-colors", count ? "bg-accent-soft text-accent-ink" : "text-ink-600 group-hover:bg-chip")}>
                  {count ? `${count} logged` : opened ? "Hide" : "Show"}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {opened && (
                  <motion.ol
                    key="rows"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={spring}
                    className="flex flex-col gap-2 overflow-hidden pt-2"
                    aria-label={`${seg.label} hours for ${dayLabel}`}
                  >
                    {segSlots.map((s) => (
                      <SlotRow
                        key={`${date}-${s.index}`}
                        date={date}
                        slot={s}
                        entries={byHour.get(s.index) ?? []}
                        state={offset < 0 || (offset === 0 && nowHour > s.index) ? "past" : offset === 0 && nowHour === s.index ? "now" : "future"}
                        open={open === s.index}
                        onToggle={() => setOpen((o) => (o === s.index ? null : s.index))}
                        onLogged={(_done, keepOpen) => {
                          if (!keepOpen) setOpen(null);
                        }}
                      />
                    ))}
                  </motion.ol>
                )}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      <p className="flex items-center justify-center gap-1.5 text-center text-[13px] text-ink-600">
        <Lock className="size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> For your own record. This is not a timesheet, and no one else sees it.
      </p>
    </div>
  );
}
