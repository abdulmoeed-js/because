"use client";

import { KEYS } from "./sync-keys";
import { announceSynced, touchedTimes } from "./local-value";
import { keptDraft } from "./win-form";

/**
 * Whose record is on this device. Signing out leaves the record here, so without this the next person
 * to sign in on a shared computer would get it merged into their own backup.
 * - Nobody yet: the first account to sign in takes over what was logged before it existed.
 * - Someone else: their record leaves the screen first. Changes that never reached their backup are set aside
 *   and come back when they sign in here again.
 */
const OWNER = "because.owner.v1";
const BACKED_UP = "because.backedup.v1";
const ASIDE = "because.aside.";
/** Belongs to the person, not the device, on top of what syncs. */
const PERSONAL = [...Object.keys(KEYS), "because.touched.v1", "because.deleted.v1", "because.welcomed.v1", "because.trustnote.v1"];

export const isSetAside = (key: string) => key.startsWith(ASIDE);
export const isDeviceOwner = (userId: string) => window.localStorage.getItem(OWNER) === userId;

/** Remember what the backup holds, so a later switch knows if anything is still only on this device. */
export function markBackedUp(touched: Record<string, string>) {
  window.localStorage.setItem(BACKED_UP, JSON.stringify(touched));
}

function allBackedUp() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(BACKED_UP) ?? "null") as Record<string, string> | null;
    const now = touchedTimes();
    return saved !== null && Object.keys(KEYS).every((k) => now[k] === saved[k]);
  } catch {
    return false;
  }
}

/** Call before showing anyone as signed in. */
export function claimDevice(userId: string) {
  const store = window.localStorage;
  const owner = store.getItem(OWNER);
  if (owner === userId) return;
  if (owner) {
    const keep = !allBackedUp();
    for (const k of PERSONAL) {
      const v = store.getItem(k);
      store.removeItem(k); // first, so moving a big record doesn't need twice the space
      if (keep && v !== null) store.setItem(`${ASIDE}${owner}.${k}`, v);
    }
    store.removeItem(BACKED_UP);
    for (const k of PERSONAL) {
      const mine = `${ASIDE}${userId}.${k}`;
      const v = store.getItem(mine);
      if (v === null) continue;
      store.removeItem(mine);
      store.setItem(k, v);
    }
    keptDraft.set(null);
  }
  store.setItem(OWNER, userId);
  if (owner) announceSynced(Object.keys(KEYS));
}

/** After an account is deleted: the record left here belongs to whoever signs up next, as before any account. */
export function releaseDevice() {
  window.localStorage.removeItem(OWNER);
  window.localStorage.removeItem(BACKED_UP);
}
