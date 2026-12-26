import { dayKey } from "./days";
import type { Entry, EntrySlot } from "./types";

/**
 * Two times per win:
 * - work time ("when I did it") is `slot`: a local wall-clock date and time the person can change;
 * - logged time ("when I wrote it down") is `loggedAt`: set once and never changed.
 * Every screen, filter, count and export uses the work time from here, so they always agree.
 * Wins saved before the work time was stored on every win fall back to their logged time.
 */
type Timed = Pick<Entry, "slot" | "loggedAt">;

const pad = (n: number) => String(n).padStart(2, "0");

/** A moment as a work time. mins 0 means a point in time, not a whole hour. */
export const slotAt = (d: Date): EntrySlot => ({ date: dayKey(d), start: `${pad(d.getHours())}:${pad(d.getMinutes())}`, mins: 0 });

export const workSlot = (e: Timed): EntrySlot => e.slot ?? slotAt(new Date(e.loggedAt));

/** YYYY-MM-DD the work was done. */
export const workDay = (e: Timed) => workSlot(e).date;
export const workHour = (e: Timed) => Number(workSlot(e).start.slice(0, 2)) % 24;

export const slotDate = (s: Pick<EntrySlot, "date" | "start">) => {
  const [y, m, d] = s.date.split("-").map(Number);
  const [h, min] = s.start.split(":").map(Number);
  return new Date(y, m - 1, d, h || 0, min || 0);
};
export const sameTime = (a: EntrySlot, b: EntrySlot) => a.date === b.date && a.start === b.start;
export const workDate = (e: Timed) => slotDate(workSlot(e));

/** Newest work first; wins from the same minute keep the order they were logged in. */
export function byWorkTime(a: Timed, b: Timed) {
  const x = workSlot(a);
  const y = workSlot(b);
  return y.date.localeCompare(x.date) || y.start.localeCompare(x.start) || b.loggedAt.localeCompare(a.loggedAt);
}

/** "9 AM" when a win was logged against a whole hour, "9:42 AM" when the minute is known. */
export function slotTime(s: EntrySlot) {
  const wholeHour = s.mins >= 60 && s.start.endsWith(":00");
  return slotDate(s).toLocaleTimeString("en", wholeHour ? { hour: "numeric" } : { hour: "numeric", minute: "2-digit" });
}
export const workTime = (e: Timed) => slotTime(workSlot(e));

/** "Tue, Dec 22, 9 AM". The year is added when it isn't this year. */
export function workStamp(e: Timed) {
  const d = workDate(e);
  const year = d.getFullYear() !== new Date().getFullYear();
  return `${d.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}) })}, ${workTime(e)}`;
}

/** Wins done in the seven days from this Monday. */
export function inWeek(entries: Entry[], monday: Date) {
  const from = dayKey(monday);
  const to = dayKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7));
  return entries.filter((e) => {
    const d = workDay(e);
    return d >= from && d < to;
  });
}

/** How many wins were done on each day. */
export function countByDay(entries: Entry[]) {
  const counts: Record<string, number> = {};
  for (const e of entries) {
    const d = workDay(e);
    counts[d] = (counts[d] ?? 0) + 1;
  }
  return counts;
}
