"use client";

import { useSyncExternalStore } from "react";
import type { ProofDraft } from "./proof";
import type { EntrySlot } from "./types";

/**
 * The one form for adding a win. The + button, the box on Today and an open hour all call openWinForm,
 * so there is a single place to type. A slot means "for this hour".
 */
type WinFormState = { open: boolean; id: number; slot?: EntrySlot };

const CLOSED: WinFormState = { open: false, id: 0 };
let state = CLOSED;
const listeners = new Set<() => void>();
const set = (next: WinFormState) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useWinForm = () => useSyncExternalStore(subscribe, () => state, () => CLOSED);
export const openWinForm = (slot?: EntrySlot) => set({ open: true, id: state.id + 1, slot });
export const closeWinForm = () => {
  if (state.open) set({ ...state, open: false });
};

/** What was typed before the form was closed without saving. Kept in memory only, so a stray tap loses nothing. */
export type KeptDraft = { did: string; result: string; proof: ProofDraft };
let kept: KeptDraft | null = null;
export const keptDraft = {
  get: () => kept,
  set: (d: KeptDraft | null) => {
    kept = d;
  },
};
