"use client";

import { useSyncExternalStore } from "react";
import type { RoleId } from "./role-packs";
import { markTouched, onExternalChange, saveLocal } from "./local-value";
import { recordDeleted, clearDeleted } from "./tombstones";

/**
 * Counters for repeat work that adds up ("how often" proof). One tap = one tick with a time.
 * Kept on this device until sign-up; maps to the counters and counter_ticks tables.
 */
export type Counter = { id: string; label: string; createdAt: string; ticks: string[]; updatedAt?: string };

export const MAX_COUNTERS = 6;

export const roleCounters: Record<RoleId, string[]> = {
  general: ["People helped", "Questions answered", "Tasks finished"],
  operations: ["Requests handled", "Issues fixed", "Reports sent"],
  support: ["Tickets solved", "Customers helped", "Escalations handled"],
  engineering: ["PRs reviewed", "Bugs fixed", "Teammates unblocked"],
  design: ["Designs shipped", "Feedback rounds", "User tests run"],
  sales: ["Calls made", "Demos given", "Follow-ups sent"],
  admin: ["Requests handled", "Meetings booked", "Trips planned"],
  project: ["Blockers removed", "Status updates sent", "Decisions logged"],
  hr: ["Interviews held", "Questions answered", "People onboarded"],
  teacher: ["Lessons taught", "Students helped", "Papers marked"],
};

const KEY = "because.counters.v1";
const EMPTY: Counter[] = [];
let cache: Counter[] | null = null;
const listeners = new Set<() => void>();

const read = (): Counter[] => {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    cache = JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as Counter[];
  } catch {
    cache = [];
  }
  return cache;
};
const write = (next: Counter[]) => {
  if (!saveLocal(KEY, JSON.stringify(next))) return false;
  cache = next;
  markTouched(KEY);
  listeners.forEach((l) => l());
  return true;
};
onExternalChange(KEY, () => {
  cache = null;
  listeners.forEach((l) => l());
});
const now = () => new Date().toISOString();

export const counterStore = {
  list: read,
  add(label: string): Counter | undefined {
    const clean = label.trim().replace(/\s+/g, " ");
    if (!clean || read().length >= MAX_COUNTERS) return;
    if (read().some((c) => c.label.toLowerCase() === clean.toLowerCase())) return;
    const c: Counter = { id: crypto.randomUUID(), label: clean, createdAt: new Date().toISOString(), ticks: [] };
    return write([...read(), c]) ? c : undefined;
  },
  tick(id: string) {
    write(read().map((c) => (c.id === id ? { ...c, ticks: [...c.ticks, now()], updatedAt: now() } : c)));
  },
  untick(id: string) {
    write(read().map((c) => (c.id === id ? { ...c, ticks: c.ticks.slice(0, -1), updatedAt: now() } : c)));
  },
  remove(id: string): { counter: Counter; index: number } | undefined {
    const index = read().findIndex((c) => c.id === id);
    if (index < 0) return;
    const counter = read()[index];
    if (!write(read().filter((c) => c.id !== id))) return;
    recordDeleted(id);
    return { counter, index };
  },
  restore({ counter, index }: { counter: Counter; index: number }) {
    clearDeleted(counter.id);
    const next = [...read()];
    next.splice(index, 0, { ...counter, updatedAt: now() });
    write(next);
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = null;
      listeners.forEach((l) => l());
    }
  });
}

export const useCounters = () => useSyncExternalStore(counterStore.subscribe, counterStore.list, () => EMPTY);

/** First day of the current quarter, local time. */
export function startOfQuarter(d = new Date()) {
  return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
}

export const countSince = (c: Counter, since: string) => c.ticks.filter((t) => t >= since).length;

/** Toast copy at weekly milestones; undefined when the count isn't one. */
export function milestone(n: number, label: string) {
  const l = label.toLowerCase();
  if (n === 1) return `First one this week. ${label} is on the board.`;
  if (n === 10) return `10 ${l} this week. That adds up.`;
  if (n === 25) return `25 ${l} this week. That's a pattern worth mentioning.`;
  if (n === 50) return `50 ${l} this week. Put that in your review.`;
  if (n === 100) return `100 ${l} this week. Legendary.`;
}
