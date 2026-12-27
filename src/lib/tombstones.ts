"use client";

/**
 * Deleted ids with the time they were deleted, so a sync doesn't bring them back from the backup.
 * Kept for 90 days.
 */
const KEY = "because.deleted.v1";
const KEEP_MS = 90 * 24 * 3600 * 1000;

export type Tombstones = Record<string, string>;

export function readDeleted(): Tombstones {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function writeDeleted(t: Tombstones) {
  const cutoff = Date.now() - KEEP_MS;
  const kept = Object.fromEntries(Object.entries(t).filter(([, at]) => Date.parse(at) > cutoff));
  try {
    window.localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // Storage full: the delete itself worked, so don't stop it.
  }
}

export function recordDeleted(id: string) {
  writeDeleted({ ...readDeleted(), [id]: new Date().toISOString() });
}

export function clearDeleted(id: string) {
  const t = readDeleted();
  delete t[id];
  writeDeleted(t);
}
