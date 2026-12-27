"use client";

import { checkActivation } from "@/lib/activation";
import { activeRoleTag } from "./role-packs";
import { useSyncExternalStore } from "react";
import type { Entry } from "./types";
import { markTouched, onExternalChange, saveLocal } from "./local-value";
import { recordDeleted, clearDeleted } from "./tombstones";
import { byWorkTime, slotAt } from "./work-time";

/** Ids added in this tab session, so the list can flash them once. */
export const freshEntryIds = new Set<string>();

/**
 * Entry store. For now entries live on this device (localStorage) so the log works
 * before sign-up exists. The same interface will be backed by Supabase in the sign-up slice.
 */
export interface EntryStore {
  list(): Entry[];
  /** Undefined, and update is false, when the device had no room. The person has been told; keep their words on screen. */
  add(input: Pick<Entry, "did" | "result" | "proofHints"> & Partial<Pick<Entry, "slot" | "proofs" | "context" | "confidential" | "proofType" | "roleId">>): Entry | undefined;
  update(id: string, patch: Partial<Pick<Entry, "did" | "result" | "proofHints" | "proofType" | "proofs" | "context" | "confidential" | "slot">>): boolean;
  remove(id: string): Entry | undefined;
  restore(entry: Entry): void;
  subscribe(listener: () => void): () => void;
}

const KEY = "because.entries.v1";
const EMPTY: Entry[] = [];

function createLocalStore(): EntryStore {
  let cache: Entry[] | null = null;
  const listeners = new Set<() => void>();

  const read = (): Entry[] => {
    if (cache) return cache;
    if (typeof window === "undefined") return EMPTY;
    try {
      cache = (JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as Entry[]).sort(byWorkTime);
    } catch {
      cache = [];
    }
    return cache;
  };
  const write = (next: Entry[]) => {
    const sorted = [...next].sort(byWorkTime);
    if (!saveLocal(KEY, JSON.stringify(sorted))) return false;
    cache = sorted;
    markTouched(KEY);
    listeners.forEach((l) => l());
    return true;
  };

  onExternalChange(KEY, () => {
    cache = null;
    listeners.forEach((l) => l());
  });

  return {
    list: read,
    add(input) {
      const now = new Date();
      const entry: Entry = {
        id: crypto.randomUUID(),
        did: input.did.trim(),
        result: input.result.trim(),
        proofHints: input.proofHints,
        loggedAt: now.toISOString(),
        slot: input.slot ?? slotAt(now),
        ...(input.proofs?.length ? { proofs: input.proofs } : {}),
        ...(input.context && (input.context.where || input.context.seenBy?.length) ? { context: input.context } : {}),
        ...(input.confidential ? { confidential: true } : {}),
        ...(input.proofType ? { proofType: input.proofType } : {}),
        ...((input.roleId ?? activeRoleTag()) ? { roleId: input.roleId ?? activeRoleTag() } : {}),
      };
      if (!write([entry, ...read()])) return undefined;
      freshEntryIds.add(entry.id);
      checkActivation(Boolean(entry.result));
      return entry;
    },
    update(id, patch) {
      const ok = write(
        read().map((e) =>
          e.id === id
            ? { ...e, ...patch, did: (patch.did ?? e.did).trim(), result: (patch.result ?? e.result).trim(), loggedAt: e.loggedAt, updatedAt: new Date().toISOString() }
            : e,
        ),
      );
      if (ok && patch.result?.trim()) checkActivation(true);
      return ok;
    },
    remove(id) {
      const found = read().find((e) => e.id === id);
      // Remove first: on a full device that is what makes room to note the deletion.
      if (!write(read().filter((e) => e.id !== id))) return undefined;
      recordDeleted(id);
      return found;
    },
    restore(entry) {
      clearDeleted(entry.id);
      write([{ ...entry, updatedAt: new Date().toISOString() }, ...read().filter((e) => e.id !== entry.id)]);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const entryStore: EntryStore = createLocalStore();

export function useEntries(): Entry[] {
  return useSyncExternalStore(entryStore.subscribe, entryStore.list, () => EMPTY);
}

/** Monday 00:00 of the current week, local time. */
export function startOfWeek(d = new Date()): Date {
  const s = new Date(d);
  const day = (s.getDay() + 6) % 7;
  s.setDate(s.getDate() - day);
  s.setHours(0, 0, 0, 0);
  return s;
}
