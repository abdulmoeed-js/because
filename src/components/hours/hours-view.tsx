"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { List, Lock } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { GapRow, SlotRow } from "@/components/hours/slot-row";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { ViewLink } from "@/components/today/view-link";
import { WeekPicker } from "@/components/today/week-picker";
import { WinsCaptured } from "@/components/today/wins-captured";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { useHourMarks } from "@/lib/hours-store";
import { countByDay, workDay, workHour } from "@/lib/work-time";
import { type Slot } from "@/lib/shift-store";
import { addDays, dayKey, longDay } from "@/lib/days";
import { useClock } from "@/lib/use-clock";
import type { Entry } from "@/lib/types";

/**
 * Hours: the whole day, midnight to midnight. No shift to set up, so a late night or a changed
 * shift still has a place. Only the hours that hold something show, with the free time between them
 * folded into one line that opens on tap.
 */
export function HoursView({ onWins }: { onWins: () => void }) {
  const now = useClock();
  const entries = useEntries();
  const marks = useHourMarks();
  const [picked, setPicked] = useState<string | null>(null); // null follows today, also past midnight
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

  function goTo(key: string) {
    setPicked(key === today ? null : key);
    setGapsOpen([]);
  }

  const row = (s: Slot) => (
    <SlotRow
      key={`${date}-${s.index}`}
      date={date}
      slot={s}
      entries={byHour.get(s.index) ?? []}
      state={date < today || (date === today && nowHour > s.index) ? "past" : nowHour === s.index ? "now" : "future"}
      onFixResult={(e) => setHelper([e])}
      dense
    />
  );

  /** Hours that hold something, and "now"; each run of free hours is one line. */
  function rows() {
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
      <PageHeader eyebrow={longDay(selectedDay)} title={date === today ? "Today" : "Your day"} summary={<WinsCaptured count={counts[date] ?? 0} when={date === today ? "today" : date < today ? "past" : "future"} />} />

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
      <ViewLink icon={List} onClick={onWins}>See my wins</ViewLink>

      <h2 className="sr-only">Your day, hour by hour</h2>
      <ol className="flex flex-col gap-1" aria-label={`Hours for ${longDay(selectedDay)}`}>
        {rows()}
      </ol>

      <p className="flex items-center justify-center gap-1.5 text-center text-[15px] text-ink-600">
        <Lock className="size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> For your own record. This is not a timesheet, and no one else sees it.
      </p>
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </div>
  );
}

