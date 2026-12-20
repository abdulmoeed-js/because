"use client";

import { useSyncExternalStore } from "react";

/**
 * Work hours (shift) and per-day slot plans, kept on this device until sign-up.
 * Times are minutes after midnight. A shift whose end is before its start runs past midnight.
 */
export type SlotKind = "focus" | "meeting" | "break";
export type Shift = { start: number; end: number; slotMins: number };
export type DayPlan = { slots: { mins: number; kind?: SlotKind; quiet?: boolean }[] };
export type Slot = { index: number; start: number; mins: number; kind?: SlotKind; quiet?: boolean };

export const DEFAULT_SHIFT: Shift = { start: 9 * 60, end: 17 * 60, slotMins: 60 };
export const SLOT_LENGTHS = [15, 30, 45, 60, 90, 120];
export const kindLabel: Record<SlotKind, string> = { focus: "Focus", meeting: "Meeting", break: "Break" };

const SHIFT_KEY = "because.shift.v1";
const DAYS_KEY = "because.days.v1";

function localValue<T>(key: string, fallback: T) {
  let cache: T | undefined;
  const listeners = new Set<() => void>();
  const get = (): T => {
    if (cache !== undefined) return cache;
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      cache = raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      cache = fallback;
    }
    return cache;
  };
  const set = (next: T) => {
    cache = next;
    window.localStorage.setItem(key, JSON.stringify(next));
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  return { get, set, subscribe, fallback };
}

const shiftValue = localValue<Shift>(SHIFT_KEY, DEFAULT_SHIFT);
const daysValue = localValue<Record<string, DayPlan>>(DAYS_KEY, {});

export const useShift = () => useSyncExternalStore(shiftValue.subscribe, shiftValue.get, () => DEFAULT_SHIFT);
export const useDays = () => useSyncExternalStore(daysValue.subscribe, daysValue.get, () => daysValue.fallback);
export const setShift = (s: Shift) => shiftValue.set(s);

/** Shift length in minutes; an end at or before the start means the shift runs overnight. */
export const shiftLength = (s: Shift) => (s.end > s.start ? s.end - s.start : s.end + 1440 - s.start);

/**
 * Lay the day's slots end to end from the shift start. Saved lengths are kept, the last
 * slot is trimmed at the shift end, and any time left over is filled with default slots.
 */
export function buildSlots(shift: Shift, plan?: DayPlan): Slot[] {
  const end = shift.start + shiftLength(shift);
  const out: Slot[] = [];
  let t = shift.start;
  for (const s of plan?.slots ?? []) {
    if (t >= end) break;
    const mins = Math.min(s.mins, end - t);
    out.push({ index: out.length, start: t, mins, kind: s.kind, quiet: s.quiet });
    t += mins;
  }
  while (t < end) {
    const mins = Math.min(shift.slotMins, end - t);
    out.push({ index: out.length, start: t, mins });
    t += mins;
  }
  return out;
}

/** Change one slot on one day (length, kind, or "nothing to note"). */
export function updateSlot(date: string, shift: Shift, index: number, patch: Partial<Omit<Slot, "index" | "start">>) {
  const days = daysValue.get();
  const slots = buildSlots(shift, days[date]).map(({ mins, kind, quiet }) => ({ mins, kind, quiet }));
  slots[index] = { ...slots[index], ...patch };
  // Re-lay so later slots move when a length changes.
  const relaid = buildSlots(shift, { slots }).map(({ mins, kind, quiet }) => ({ mins, kind, quiet }));
  daysValue.set({ ...days, [date]: { slots: relaid } });
}

export function resetDay(date: string) {
  const { [date]: _removed, ...rest } = daysValue.get();
  void _removed;
  daysValue.set(rest);
}

/** "9:00 AM" for minutes after midnight (wraps past midnight). */
export function fmtMin(m: number) {
  const h24 = Math.floor(m / 60) % 24;
  const mm = String(m % 60).padStart(2, "0");
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${mm} ${h24 < 12 ? "AM" : "PM"}`;
}
export const toHHMM = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const fromHHMM = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const fmtDuration = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`);

/** YYYY-MM-DD in local time. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
