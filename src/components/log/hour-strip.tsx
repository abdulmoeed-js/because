"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import clsx from "clsx";
import { ChevronDown, Clock } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { outlined, pickedCls } from "@/components/ui/controls";
import { DateJump } from "@/components/ui/date-jump";
import { addDays, dayKey, dayName } from "@/lib/days";
import { useEntries } from "@/lib/entry-store";
import { hourLabel } from "@/lib/hours-store";
import { toHHMM } from "@/lib/shift-store";
import { spring } from "@/lib/motion";
import { sameTime, slotAt, slotDate, slotTime, workDay, workHour } from "@/lib/work-time";
import { useClock } from "@/lib/use-clock";
import type { Entry, EntrySlot } from "@/lib/types";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const wholeHour = (date: string, hour: number): EntrySlot => ({ date, start: toHHMM(hour * 60), mins: 60 });

/** The pill that opens the strip: "Today, 9 AM", "Mon, Dec 21, 9:42 AM", or "Just now" while no time is set. */
export function WhenButton({ value, open, onClick }: { value: EntrySlot | null; open: boolean; onClick: () => void }) {
  return (
    <motion.button type="button" aria-expanded={open} onClick={onClick} whileTap={{ scale: 0.95 }} className={clsx("inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[15px] font-semibold transition-colors", value ? pickedCls : outlined)}>
      <Clock className="size-4" strokeWidth={1.75} aria-hidden />
      {value ? `${dayName(value.date, new Date())}, ${slotTime(value)}` : "Just now"}
      <ChevronDown className={clsx("size-4 transition-transform", open && "rotate-180")} strokeWidth={2} aria-hidden />
    </motion.button>
  );
}

/**
 * When a win happened, picked from the day itself: a solid bar is an hour that has a win, a dashed one is empty.
 * It covers midnight to midnight like the Hours view, so late nights and changing shifts need no setup.
 */
export function HourStrip({ value, onChange, opened, editingId, idPrefix }: { value: EntrySlot; onChange: (s: EntrySlot) => void; /** The hour the form was opened from, or the saved time of a win being edited. It can be picked even if it hasn't come yet. */ opened?: EntrySlot; /** The win being edited, so it isn't listed as "already here". */ editingId?: string; idPrefix: string }) {
  const now = new Date(useClock());
  const entries = useEntries();
  const [exact, setExact] = useState(false);
  const strip = useRef<HTMLDivElement>(null);

  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));
  const older = value.date !== today && value.date !== yesterday;
  const hour = Number(value.start.slice(0, 2));

  const byHour = new Map<number, Entry[]>();
  for (const e of entries) {
    if (e.id !== editingId && workDay(e) === value.date) byHour.set(workHour(e), [...(byHour.get(workHour(e)) ?? []), e]);
  }
  const isOpened = (s: EntrySlot) => Boolean(opened && sameTime(s, opened));
  const notYet = (s: EntrySlot) => slotDate(s) > now && !isOpened(s);

  // Bring the picked hour into view when it isn't, without moving the strip under a finger.
  useLayoutEffect(() => {
    const box = strip.current;
    const cell = box?.querySelector<HTMLElement>("[data-picked]");
    if (!box || !cell) return;
    const left = cell.offsetLeft - box.scrollLeft;
    if (left < 0 || left + cell.offsetWidth > box.clientWidth) box.scrollLeft = cell.offsetLeft - (box.clientWidth - cell.offsetWidth) / 2;
  }, [hour, value.date]);

  function pickDay(date: string) {
    if (date === value.date) return;
    // Minutes only carry over to another day when they were set on purpose.
    const next = exact ? { ...value, date } : wholeHour(date, hour);
    onChange(notYet(next) ? slotAt(new Date()) : next);
  }

  function pickHour(h: number) {
    setExact(false);
    onChange(wholeHour(value.date, h));
  }

  const here = byHour.get(hour) ?? [];
  const note = notYet(value)
    ? "That time hasn't happened yet. Pick a time up to now."
    : here.length
      ? `Already here: ${here[0].did.replace(/[.!?\s]+$/, "")}${here.length > 1 ? `, and ${here.length - 1} more` : ""}.${editingId ? "" : " You can add another."}`
      : "Nothing saved at this hour yet.";

  return (
    <div role="group" aria-label="When you did it" className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1 tablet:gap-2">
        <Chip selected={value.date === today} onClick={() => pickDay(today)}>Today</Chip>
        <Chip selected={value.date === yesterday} onClick={() => pickDay(yesterday)}>Yesterday</Chip>
        <DateJump label={older ? dayName(value.date, now) : "Other day"} picked={older} max={today} value={value.date} onPick={pickDay} />
      </div>

      <div ref={strip} role="radiogroup" aria-label="Hour" className="relative flex gap-1.5 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:none] pointer-fine:pb-3 pointer-fine:[scrollbar-color:var(--color-outline)_transparent] pointer-fine:[scrollbar-width:thin]">
        {HOURS.map((h) => {
          const picked = h === hour;
          const has = byHour.has(h);
          const off = notYet(wholeHour(value.date, h));
          return (
            <label
              key={h}
              data-picked={picked || undefined}
              className={clsx(
                "relative flex h-16 w-[54px] flex-none flex-col items-center justify-center gap-2 rounded-2xl text-[13px] tabular transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-strong",
                picked ? "bg-accent-strong font-bold text-white" : "bg-chip font-medium text-ink",
                off ? "opacity-45" : "cursor-pointer",
                !off && !picked && "hover:bg-pressed",
              )}
            >
              <input
                type="radio"
                name={`${idPrefix}-hour`}
                checked={picked}
                disabled={off}
                aria-label={`${hourLabel(h)}, ${has ? "has a win" : "empty"}`}
                onChange={() => pickHour(h)}
                // Tapping the picked hour again drops the minutes: "9:48 PM" becomes "9 PM".
                onClick={() => picked && pickHour(h)}
                className="absolute inset-0 size-full cursor-[inherit] appearance-none rounded-2xl outline-none"
              />
              <span aria-hidden>{hourLabel(h)}</span>
              <span aria-hidden className={clsx("h-2 w-[22px] rounded-full", has ? (picked ? "bg-white" : "bg-accent-strong") : ["border-[1.5px] border-dashed", picked ? "border-white" : "border-track"])} />
            </label>
          );
        })}
      </div>

      <p aria-live="polite" className="line-clamp-2 text-[15px] leading-snug text-ink-600">{note}</p>

      <div className="flex min-h-11 flex-wrap items-center gap-x-3">
        <button type="button" aria-expanded={exact} onClick={() => setExact((v) => !v)} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">
          Set exact time
        </button>
        <AnimatePresence initial={false}>
          {exact && (
            <motion.input
              key="exact"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={spring}
              type="time"
              aria-label="Exact time"
              value={value.start}
              onChange={(e) => e.target.value && onChange({ ...value, start: e.target.value.slice(0, 5), mins: 0 })}
              className="h-11 rounded-[14px] bg-chip px-3 text-[17px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent-strong"
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
