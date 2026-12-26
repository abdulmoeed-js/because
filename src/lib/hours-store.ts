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

/** "9 AM", "12 PM". */
export const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h % 24 < 12 ? "AM" : "PM"}`;

/** Today opens on the wins list. The hourly view is a choice, remembered on this device. */
export type TodayView = "wins" | "hours";
const todayView = localValue<TodayView>("because.todayview.v1", "wins");
export const useTodayView = () => useSyncExternalStore(todayView.subscribe, todayView.get, () => todayView.fallback);
export const setTodayView = (v: TodayView) => todayView.set(v);

/** Counters on Today, off until switched on in Settings. Counts are kept either way. */
const showCounters = localValue<boolean>("because.showcounters.v1", false);
export const useShowCounters = () => useSyncExternalStore(showCounters.subscribe, showCounters.get, () => false);
export const setShowCounters = (on: boolean) => showCounters.set(on);
