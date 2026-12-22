"use client";

import { useSyncExternalStore } from "react";
import { supabaseBrowser } from "./supabase";
import { authStore } from "./auth";
import { announceSynced, onLocalWrite, touchedTimes } from "./local-value";
import { readDeleted, writeDeleted, type Tombstones } from "./tombstones";
import { DEFAULT_REMINDER, type Reminder } from "./recap-store";
import { byWorkTime } from "./work-time";
import type { Entry } from "./types";

/**
 * Backup and sync. The device stays the working copy; the account keeps one private
 * document (the "vault") that every signed-in device merges with:
 * - lists (entries, counters, saved views) merge item by item, newest edit wins, deletions stick;
 * - week and day maps merge key by key;
 * - single settings take whichever device changed them last.
 * Screenshots stay on the device they were taken on.
 */

type Kind = "list" | "map" | "value" | "raw";
const KEYS: Record<string, Kind> = {
  "because.entries.v1": "list",
  "because.counters.v1": "list",
  "because.filters.v1": "list",
  "because.recaps.v1": "map",
  "because.days.v1": "map",
  "because.hourmarks.v1": "map",
  "because.inbox.v1": "map",
  "because.reviews.v1": "map",
  "because.review-pack.v1": "map",
  "because.roles.v1": "value",
  "because.role.v1": "raw",
  "because.shift.v1": "value",
  "because.reminder.v1": "value",
  "because.update.v1": "value",
  "because.pro-interest.v1": "value",
};

export type Vault = { v: 1; keys: Record<string, unknown>; touched: Record<string, string>; deleted: Tombstones };
type Item = { id: string; updatedAt?: string; loggedAt?: string; createdAt?: string };

const stamp = (i: Item) => i.updatedAt ?? i.loggedAt ?? i.createdAt ?? "";
const later = (a?: string, b?: string) => ((a ?? "") >= (b ?? "") ? a : b);

function readLocal(key: string): unknown {
  const raw = window.localStorage.getItem(key);
  if (raw == null) return undefined;
  if (KEYS[key] === "raw") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function localVault(): Vault {
  const keys: Record<string, unknown> = {};
  for (const k of Object.keys(KEYS)) {
    const v = readLocal(k);
    if (v !== undefined) keys[k] = v;
  }
  const touched = touchedTimes();
  return { v: 1, keys, touched: Object.fromEntries(Object.keys(KEYS).filter((k) => touched[k]).map((k) => [k, touched[k]])), deleted: readDeleted() };
}

function mergeList(a: Item[] = [], b: Item[] = [], deleted: Tombstones): Item[] {
  const byId = new Map<string, Item>();
  // b first so a (this device) keeps its order for ties.
  for (const item of [...b, ...a]) {
    const prev = byId.get(item.id);
    if (!prev || stamp(item) >= stamp(prev)) byId.set(item.id, item);
  }
  const out = [...byId.values()].filter((i) => !deleted[i.id] || stamp(i) > deleted[i.id]);
  // Keep this device's order, then anything new from the backup.
  const order = new Map(a.map((i, n) => [i.id, n]));
  return out.sort((x, y) => (order.get(x.id) ?? Infinity) - (order.get(y.id) ?? Infinity));
}

/** Pure merge of this device with the backup. Exported for tests. */
export function mergeVaults(local: Vault, remote: Vault | null): Vault {
  if (!remote) return local;
  const deleted: Tombstones = { ...remote.deleted };
  for (const [id, at] of Object.entries(local.deleted)) deleted[id] = later(at, deleted[id])!;

  const keys: Record<string, unknown> = {};
  const touched: Record<string, string> = {};
  for (const [k, kind] of Object.entries(KEYS)) {
    const l = local.keys[k];
    const r = remote.keys[k];
    const lt = local.touched[k];
    const rt = remote.touched[k];
    const t = later(lt, rt);
    if (t) touched[k] = t;
    if (l === undefined && r === undefined) continue;
    if (l === undefined) keys[k] = r;
    else if (r === undefined) keys[k] = l;
    else if (kind === "list") {
      const merged = mergeList(l as Item[], r as Item[], deleted);
      keys[k] = k === "because.entries.v1" ? (merged as unknown as Entry[]).sort(byWorkTime) : merged;
    } else if (kind === "map") {
      const newerLocal = (lt ?? "") >= (rt ?? "");
      keys[k] = newerLocal ? { ...(r as object), ...(l as object) } : { ...(l as object), ...(r as object) };
    } else keys[k] = (lt ?? "") >= (rt ?? "") ? l : r;
  }
  return { v: 1, keys, touched, deleted };
}

function applyLocally(merged: Vault) {
  const changed: string[] = [];
  for (const [k, v] of Object.entries(merged.keys)) {
    const next = KEYS[k] === "raw" ? String(v) : JSON.stringify(v);
    if (window.localStorage.getItem(k) !== next) {
      window.localStorage.setItem(k, next);
      changed.push(k);
    }
  }
  window.localStorage.setItem("because.touched.v1", JSON.stringify({ ...touchedTimes(), ...merged.touched }));
  writeDeleted(merged.deleted);
  if (changed.length) announceSynced(changed);
  return changed;
}

// Status for the Settings card.
export type SyncStatus = { state: "idle" | "syncing" | "error"; lastAt?: string; pulled?: number };
let status: SyncStatus = { state: "idle" };
const listeners = new Set<() => void>();
const setStatus = (s: SyncStatus) => {
  status = s;
  listeners.forEach((l) => l());
};
const syncStore = {
  get: () => status,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
export const useSyncStatus = () => useSyncExternalStore(syncStore.subscribe, syncStore.get, () => status);

let running: Promise<number> | null = null;
let again = false;

/** Pull, merge, write back. Returns how many device keys changed. */
export function syncNow(): Promise<number> {
  if (running) {
    again = true;
    return running;
  }
  running = run().finally(() => {
    running = null;
    if (again) {
      again = false;
      void syncNow();
    }
  });
  return running;
}

async function run(): Promise<number> {
  const auth = authStore.get();
  if (auth.status !== "in") return 0;
  setStatus({ ...status, state: "syncing" });
  try {
    const sb = supabaseBrowser();
    const { data, error } = await sb.from("vaults").select("data").eq("user_id", auth.userId).maybeSingle();
    if (error) throw error;
    const remote = (data?.data as Vault | undefined)?.v === 1 ? (data!.data as Vault) : null;
    const merged = mergeVaults(localVault(), remote);
    const changed = applyLocally(merged);
    if (JSON.stringify(merged) !== JSON.stringify(remote)) {
      const { error: upErr } = await sb.from("vaults").upsert({ user_id: auth.userId, data: merged });
      if (upErr) throw upErr;
    }
    await pushProfile(auth.userId, merged);
    setStatus({ state: "idle", lastAt: new Date().toISOString(), pulled: changed.length });
    return changed.length;
  } catch (e) {
    console.error("sync failed", e);
    setStatus({ ...status, state: "error" });
    return 0;
  }
}

let lastProfile = "";
/** Reminder day, time and time zone go to the profile so the server knows when to email. */
async function pushProfile(userId: string, v: Vault) {
  const r = (v.keys["because.reminder.v1"] as Reminder | undefined) ?? DEFAULT_REMINDER;
  const role = v.keys["because.role.v1"] as string | undefined;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const profile = { recap_weekday: r.day, recap_time: r.time, timezone, ...(role ? { role } : {}) };
  const sig = JSON.stringify([profile, r.email]);
  if (sig === lastProfile) return;
  const sb = supabaseBrowser();
  const { error } = await sb.from("profiles").update(profile).eq("id", userId);
  if (error) throw error;
  const { error: e2 } = await sb.from("reminder_prefs").update({ enabled: r.email }).eq("user_id", userId).eq("channel", "email");
  if (e2) throw e2;
  lastProfile = sig;
}

/** Keeps the backup current: on sign-in, a few seconds after changes, and when the tab comes back. */
export function startSync() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastUser = "";
  const offAuth = authStore.subscribe(() => {
    const a = authStore.get();
    const id = a.status === "in" ? a.userId : "";
    if (id && id !== lastUser) {
      lastProfile = "";
      void syncNow();
    }
    lastUser = id;
  });
  const offWrite = onLocalWrite((key) => {
    if (!(key in KEYS)) return;
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 2500);
  });
  const onVisible = () => {
    if (document.visibilityState !== "visible") return;
    const last = status.lastAt ? Date.parse(status.lastAt) : 0;
    if (Date.now() - last > 60_000) void syncNow();
  };
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    offAuth();
    offWrite();
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
