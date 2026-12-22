"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Lock, Rows2, Rows4 } from "lucide-react";
import clsx from "clsx";
import { PageHeader } from "@/components/shell/page-header";
import { GapRow, SlotRow } from "@/components/hours/slot-row";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { WeekPicker } from "@/components/today/week-picker";
import { WinsCaptured } from "@/components/today/wins-captured";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { SEGMENTS, hourLabel, setDayView, useDayView, useHourMarks, type DayView } from "@/lib/hours-store";
import { countByDay, workDay, workHour } from "@/lib/work-time";
import { type Slot } from "@/lib/shift-store";
import { addDays, dayKey, longDay } from "@/lib/days";
import { useClock } from "@/lib/use-clock";
import type { Entry } from "@/lib/types";
import { spring } from "@/lib/motion";

type SegmentId = (typeof SEGMENTS)[number]["id"];

/**
 * Hours: the whole day, midnight to midnight. No shift to set up, so a late night or a changed
 * shift still has a place. Empty hours are a slim line that opens on tap.
 * - Full: quiet parts of the day fold away; the current hour and any hour with a win stay open.
 * - Compact: only the hours that hold something, with the free time between them folded into one line.
 */
export function HoursView() {
  const now = useClock();
  const entries = useEntries();
  const marks = useHourMarks();
  const view = useDayView();
  const [picked, setPicked] = useState<string | null>(null); // null follows today, also past midnight
  const [open, setOpen] = useState<number | null>(null);
  const [toggled, setToggled] = useState<Partial<Record<SegmentId, boolean>>>({});
  const [gapsOpen, setGapsOpen] = useState<number[]>([]);
  const [helper, setHelper] = useState<Entry[] | null>(null);
  const scrolled = useRef(false);

  const today = now ? dayKey(new Date(now)) : "";
  const date = picked ?? today;
  const nowHour = now && date === today ? new Date(now).getHours() : -1;

  // Jump to the current hour once, on first open of today.
  useEffect(() => {
    if (!now || scrolled.current) return;
    scrolled.current = true;
    const el = document.getElementById(`hour-${new Date(now).getHours()}`);
    if (el && el.getBoundingClientRect().top > window.innerHeight * 0.8) {
      setTimeout(() => el.scrollIntoView({ block: "nearest", behavior: "smooth" }), 350);
    }
  }, [now]);

  if (!now) return <PageSkeleton />;

  const dayMarks = marks[date] ?? {};
  const byHour = new Map<number, Entry[]>();
  for (const e of entries) {
    if (workDay(e) !== date) continue;
    const h = workHour(e);
    byHour.set(h, [e, ...(byHour.get(h) ?? [])]); // the store is newest first; an hour reads oldest first
  }
  const slots: Slot[] = Array.from({ length: 24 }, (_, h) => ({ index: h, start: h * 60, mins: 60, ...dayMarks[h] }));
  const counts = countByDay(entries);
  const holds = (s: Slot) => byHour.has(s.index) || Boolean(s.kind || s.quiet);

  const busy = (seg: (typeof SEGMENTS)[number]) => slots.slice(seg.from, seg.to).some(holds);
  const nothingThatDay = SEGMENTS.every((s) => !busy(s));
  const defaultOpen = (seg: (typeof SEGMENTS)[number]) =>
    busy(seg) || (nowHour >= seg.from && nowHour < seg.to) || (nothingThatDay && nowHour < 0 && (seg.id === "morning" || seg.id === "afternoon"));
  const isOpen = (seg: (typeof SEGMENTS)[number]) => toggled[seg.id] ?? defaultOpen(seg);

  function goTo(key: string) {
    setPicked(key === today ? null : key);
    setOpen(null);
    setToggled({});
    setGapsOpen([]);
  }

  const row = (s: Slot) => (
    <SlotRow
      key={`${date}-${s.index}`}
      date={date}
      slot={s}
      entries={byHour.get(s.index) ?? []}
      state={date < today || (date === today && nowHour > s.index) ? "past" : nowHour === s.index ? "now" : "future"}
      open={open === s.index}
      onToggle={() => setOpen((o) => (o === s.index ? null : s.index))}
      onClose={() => setOpen(null)}
      onFixResult={(e) => setHelper([e])}
      dense={view === "compact"}
    />
  );

  /** Compact day: hours that hold something, "now" and the open one; each run of free hours is one line. */
  function compactRows() {
    const out: React.ReactNode[] = [];
    let run: Slot[] = [];
    const flush = () => {
      if (!run.length) return;
      const first = run[0].index;
      if (gapsOpen.includes(first)) out.push(...run.map(row));
      else out.push(<GapRow key={`gap-${date}-${first}`} from={first} to={run[run.length - 1].index + 1} onOpen={() => setGapsOpen((g) => [...g, first])} />);
      run = [];
    };
    for (const s of slots) {
      if (holds(s) || s.index === nowHour) {
        flush();
        out.push(row(s));
      } else run.push(s);
    }
    flush();
    return out;
  }

  const selectedDay = new Date(`${date}T12:00:00`);
  const monday = startOfWeek(selectedDay);

  return (
    <div className="flex w-full flex-col gap-5">
      <PageHeader eyebrow={longDay(selectedDay)} title="Hours" tabs="today" summary={<WinsCaptured count={counts[date] ?? 0} when={date === today ? "today" : date < today ? "past" : "future"} />} />

      <WeekPicker
        weekStart={monday}
        today={today}
        counts={counts}
        selected={date}
        onSelect={goTo}
        onWeek={(m) => goTo(dayKey(addDays(m, (selectedDay.getDay() + 6) % 7)))}
        onJump={goTo}
        future
      />

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-ink">Your day, hour by hour</h2>
        <DayViewSwitch value={view} onChange={setDayView} />
      </div>

      {view === "compact" ? (
        <ol className="flex flex-col gap-1" aria-label={`Hours for ${longDay(selectedDay)}`}>
          {compactRows()}
        </ol>
      ) : (
        <div className="flex flex-col gap-3">
          {SEGMENTS.map((seg) => {
            const segSlots = slots.slice(seg.from, seg.to);
            const count = segSlots.reduce((n, s) => n + (byHour.get(s.index)?.length ?? 0), 0);
            const opened = isOpen(seg);
            return (
              <section key={seg.id} aria-label={seg.label}>
                <button
                  type="button"
                  aria-expanded={opened}
                  onClick={() => setToggled((t) => ({ ...t, [seg.id]: !opened }))}
                  className="group flex min-h-11 w-full items-center gap-2 rounded-full px-1 py-1.5 text-left"
                >
                  <ChevronDown className={clsx("size-4 text-accent-strong transition-transform duration-200", !opened && "-rotate-90")} strokeWidth={2} aria-hidden />
                  <span className="text-[15px] font-semibold text-ink">{seg.label}</span>
                  <span className="text-[13px] text-ink-600 tabular">{hourLabel(seg.from)} – {hourLabel(seg.to)}</span>
                  <span className="flex-1" />
                  <span className={clsx("rounded-full px-2.5 py-1 text-[13px] font-semibold tabular transition-colors", count ? "bg-accent-soft text-accent-ink" : "text-ink-600 group-hover:bg-chip")}>
                    {count ? `${count} ${count === 1 ? "win" : "wins"}` : opened ? "Hide" : "Show"}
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
                      className="-mx-1 flex flex-col gap-1 overflow-hidden px-1 py-1"
                      aria-label={`${seg.label}, ${longDay(selectedDay)}`}
                    >
                      {segSlots.map(row)}
                    </motion.ol>
                  )}
                </AnimatePresence>
              </section>
            );
          })}
        </div>
      )}

      <p className="flex items-center justify-center gap-1.5 text-center text-[13px] text-ink-600">
        <Lock className="size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> For your own record. This is not a timesheet, and no one else sees it.
      </p>
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </div>
  );
}

const views: { id: DayView; label: string; Icon: typeof Rows2 }[] = [
  { id: "full", label: "Full", Icon: Rows2 },
  { id: "compact", label: "Compact", Icon: Rows4 },
];

function DayViewSwitch({ value, onChange }: { value: DayView; onChange: (v: DayView) => void }) {
  return (
    <div role="group" aria-label="Day view" className="flex flex-none rounded-full bg-chip p-1">
      {views.map(({ id, label, Icon }) => {
        const on = value === id;
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => onChange(id)} className={clsx("relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors", on ? "text-accent-ink" : "text-ink-600 hover:text-ink")}>
            {on && <motion.span layoutId="day-view-pill" transition={spring} className="absolute inset-0 rounded-full bg-accent" aria-hidden />}
            <Icon className="relative size-4" strokeWidth={1.75} aria-hidden />
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
