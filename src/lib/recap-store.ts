"use client";

import { useSyncExternalStore } from "react";
import { localValue } from "./local-value";
import { startOfWeek } from "./entry-store";
import { dateKey } from "./shift-store";

/**
 * Friday recap: one record per week (keyed by its Monday), a weekly streak that survives one skip,
 * and the reminder the person picked. On this device until sign-up; reminders send after sign-up.
 */
export type WeekRecap = { doneAt?: string; skipped?: boolean; topId?: string };
/** emailAt is when the person turned email on. Email used to start on, so without it nobody chose it. */
export type Reminder = { day: number; time: string; email: boolean; emailAt?: string; push: boolean };

/** day uses JS numbering: 0 Sunday … 5 Friday. */
export const DEFAULT_REMINDER: Reminder = { day: 5, time: "16:00", email: false, push: false };
export const emailOn = (r: Reminder) => r.email && Boolean(r.emailAt);
export const DAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

const recaps = localValue<Record<string, WeekRecap>>("because.recaps.v1", {});
const reminder = localValue<Reminder>("because.reminder.v1", DEFAULT_REMINDER);

export const weekKey = (d = new Date()) => dateKey(startOfWeek(d));
const prevWeek = (key: string, n = 1) => {
  const [y, m, d] = key.split("-").map(Number);
  return dateKey(new Date(y, m - 1, d - 7 * n));
};

export const useRecaps = () => useSyncExternalStore(recaps.subscribe, recaps.get, () => recaps.fallback);
export const useReminder = () => useSyncExternalStore(reminder.subscribe, reminder.get, () => DEFAULT_REMINDER);
export const setReminder = (r: Reminder) => reminder.set(r);

export const recapStore = {
  done(topId?: string, key = weekKey()) {
    recaps.set({ ...recaps.get(), [key]: { doneAt: new Date().toISOString(), topId } });
  },
  skip(key = weekKey()) {
    recaps.set({ ...recaps.get(), [key]: { skipped: true } });
  },
  reopen(key = weekKey()) {
    const next = { ...recaps.get() };
    delete next[key];
    recaps.set(next);
  },
};

const kept = (r?: WeekRecap) => Boolean(r?.doneAt || r?.skipped);

/** Weeks in a row with a recap (a skipped week keeps the streak). This week counts once it is done. */
export function streak(all: Record<string, WeekRecap>, now = new Date()) {
  let key = weekKey(now);
  if (!kept(all[key])) key = prevWeek(key);
  let n = 0;
  while (kept(all[key])) {
    if (all[key].doneAt) n++;
    key = prevWeek(key);
  }
  return n;
}

/** One skip at a time: not allowed if any of the last 3 weeks was skipped. */
export function canSkip(all: Record<string, WeekRecap>, now = new Date()) {
  const key = weekKey(now);
  if (kept(all[key])) return false;
  return [1, 2, 3].every((n) => !all[prevWeek(key, n)]?.skipped);
}

/** True once this week's reminder time has passed and the recap isn't done or skipped. */
export function recapDue(all: Record<string, WeekRecap>, r: Reminder, now = new Date()) {
  if (kept(all[weekKey(now)])) return false;
  const moment = startOfWeek(now);
  moment.setDate(moment.getDate() + ((r.day + 6) % 7));
  const [h, m] = r.time.split(":").map(Number);
  moment.setHours(h || 0, m || 0, 0, 0);
  return now >= moment;
}

/** "December 21 to 27", or "December 28 to January 3" when the week crosses a month. */
export function weekRange(now = new Date()) {
  const s = startOfWeek(now);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  const f = (d: Date) => d.toLocaleDateString("en", { month: "long", day: "numeric" });
  return `${f(s)} to ${s.getMonth() === e.getMonth() ? e.getDate() : f(e)}`;
}
