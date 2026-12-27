"use client";

import { toast } from "sonner";

/**
 * Device storage helpers.
 * - Every write records when that key last changed (because.touched.v1), so sync can tell which copy is newer.
 * - Sync announces keys it rewrote, so open screens reload them.
 */
const TOUCHED = "because.touched.v1";
const LOCAL_WRITE = "because:local-write";
const SYNCED = "because:synced";

/**
 * Write to this device. False when the browser refuses, usually because its storage is full; the person is told,
 * so nothing ever looks saved when it isn't.
 */
export function saveLocal(key: string, text: string): boolean {
  try {
    window.localStorage.setItem(key, text);
    return true;
  } catch {
    toast.error("Not saved. This browser has no room left for Because.", {
      id: "storage-full", // one message, however many writes fail
      description: "Delete some old wins to make room. You can download a copy first from the You page.",
      duration: 10_000,
    });
    return false;
  }
}

export function touchedTimes(): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(TOUCHED) ?? "{}");
  } catch {
    return {};
  }
}

/** Call after any write made by the person (not by sync). */
export function markTouched(key: string) {
  if (typeof window === "undefined") return;
  const t = touchedTimes();
  t[key] = new Date().toISOString();
  try {
    window.localStorage.setItem(TOUCHED, JSON.stringify(t));
  } catch {
    // The change itself is saved. Only its time is missing, so sync may treat it as older.
  }
  window.dispatchEvent(new CustomEvent(LOCAL_WRITE, { detail: key }));
}

export function onLocalWrite(cb: (key: string) => void) {
  const h = (e: Event) => cb((e as CustomEvent<string>).detail);
  window.addEventListener(LOCAL_WRITE, h);
  return () => window.removeEventListener(LOCAL_WRITE, h);
}

/** Sync tells open screens which keys it replaced. */
export function announceSynced(keys: string[]) {
  window.dispatchEvent(new CustomEvent(SYNCED, { detail: keys }));
}

/** Runs cb when another tab or a sync changed this key. */
export function onExternalChange(key: string, cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const storage = (e: StorageEvent) => e.key === key && cb();
  const synced = (e: Event) => (e as CustomEvent<string[]>).detail.includes(key) && cb();
  window.addEventListener("storage", storage);
  window.addEventListener(SYNCED, synced);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(SYNCED, synced);
  };
}

/** A small JSON value in localStorage with change listeners, for useSyncExternalStore. */
export function localValue<T>(key: string, fallback: T) {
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
    cache = next; // also when it can't be stored, so words being typed stay on screen
    if (saveLocal(key, JSON.stringify(next))) markTouched(key);
    listeners.forEach((l) => l());
  };
  onExternalChange(key, () => {
    cache = undefined;
    listeners.forEach((l) => l());
  });
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  return { get, set, subscribe, fallback };
}
