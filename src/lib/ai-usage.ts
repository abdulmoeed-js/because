"use client";

import { useSyncExternalStore } from "react";
import { startOfWeek } from "./entry-store";

/**
 * Free plan: 10 AI fixes a week, counted on this device until sign-up.
 * Tokens are kept so we can see the real cost per Free user (target: well under $0.01 a week).
 */
export const FREE_WEEKLY = 10;

type Usage = { uses: string[]; inputTokens: number; outputTokens: number };
const KEY = "because.ai.v1";
const EMPTY: Usage = { uses: [], inputTokens: 0, outputTokens: 0 };
let cache: Usage | null = null;
const listeners = new Set<() => void>();

const read = (): Usage => {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    cache = { ...EMPTY, ...(JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Usage>) };
  } catch {
    cache = EMPTY;
  }
  return cache;
};
const write = (next: Usage) => {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full: the count holds until the page closes, and the person still gets the fix they asked for.
  }
  listeners.forEach((l) => l());
};

export const aiUsage = {
  get: read,
  record(inputTokens: number, outputTokens: number) {
    const u = read();
    // Keep only this week's timestamps so the list stays small.
    const since = startOfWeek().toISOString();
    write({ uses: [...u.uses.filter((t) => t >= since), new Date().toISOString()], inputTokens: u.inputTokens + inputTokens, outputTokens: u.outputTokens + outputTokens });
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

/** Fixes used this week. Returns 0 on the server so prerendering stays deterministic. */
export function useAiUsedThisWeek() {
  const u = useSyncExternalStore(aiUsage.subscribe, read, () => EMPTY);
  if (!u.uses.length) return 0;
  const since = startOfWeek().toISOString();
  return u.uses.filter((t) => t >= since).length;
}
