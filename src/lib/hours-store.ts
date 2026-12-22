"use client";

import { useSyncExternalStore } from "react";
import { localValue } from "./local-value";
import type { SlotKind } from "./shift-store";

/**
 * The Hours view covers the whole day: 24 one-hour rows, no shift to set up, so overtime and
 * changing shifts just work. Per hour you can mark what it was (focus, meeting, break) or
 * "nothing to note". Kept per local date.
 */
export type HourMark = { kind?: SlotKind; quiet?: boolean };
export type HourMarks = Record<string, Record<string, HourMark>>;

const marks = localValue<HourMarks>("because.hourmarks.v1", {});

export const useHourMarks = () => useSyncExternalStore(marks.subscribe, marks.get, () => marks.fallback);

export function setHourMark(date: string, hour: number, patch: HourMark) {
  const all = marks.get();
  const day = { ...(all[date] ?? {}) };
  const next = { ...(day[hour] ?? {}), ...patch };
  if (!next.kind && !next.quiet) delete day[hour];
  else day[hour] = next;
  marks.set({ ...all, [date]: day });
}

export const SEGMENTS = [
  { id: "night", label: "Night", range: "12–6", from: 0, to: 6 },
  { id: "morning", label: "Morning", range: "6–12", from: 6, to: 12 },
  { id: "afternoon", label: "Afternoon", range: "12–6", from: 12, to: 18 },
  { id: "evening", label: "Evening", range: "6–12", from: 18, to: 24 },
] as const;

/** "9 AM", "12 PM". */
export const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h % 24 < 12 ? "AM" : "PM"}`;

/** Full shows every hour; compact folds free time away. Remembered on this device. */
export type DayView = "full" | "compact";
const dayView = localValue<DayView>("because.dayview.v1", "full");
export const useDayView = () => useSyncExternalStore(dayView.subscribe, dayView.get, () => dayView.fallback);
export const setDayView = (v: DayView) => dayView.set(v);

/** Today opens on the wins list. The hourly view is a choice, remembered on this device. */
export type TodayView = "wins" | "hours";
const todayView = localValue<TodayView>("because.todayview.v1", "wins");
export const useTodayView = () => useSyncExternalStore(todayView.subscribe, todayView.get, () => todayView.fallback);
export const setTodayView = (v: TodayView) => todayView.set(v);
