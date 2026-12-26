"use client";

import { useSyncExternalStore } from "react";
import { features } from "./features";
import { localValue } from "./local-value";
import { isVague } from "./result-helper";
import { useEntries } from "./entry-store";
import { workDate } from "./work-time";
import type { Entry } from "./types";

/**
 * Priority inbox: wins that need one more step before they count as proof.
 * - result: nothing written under "So that" yet
 * - stronger: the result is vague ("helped", "it went well")
 * - proof: a result but no proof or context, from the last 30 days
 * "Done" hides a win from one reason without changing the win.
 */
export type Reason = "result" | "stronger" | "proof";
export const reasonLabel: Record<Reason, { title: string; hint: string }> = {
  result: { title: "What changed is missing", hint: "Say what changed because you did it." },
  stronger: { title: "Make it stronger", hint: "What changed is not clear yet. Add one more detail." },
  proof: { title: "No evidence yet", hint: "A proof type says what kind of win it is. Evidence is a link, a quote or a number that backs it up." },
};

const dismissed = localValue<Record<string, Reason[]>>("because.inbox.v1", {});
const useDismissed = () => useSyncExternalStore(dismissed.subscribe, dismissed.get, () => dismissed.fallback);

export function dismiss(id: string, reason: Reason) {
  const all = dismissed.get();
  dismissed.set({ ...all, [id]: [...new Set([...(all[id] ?? []), reason])] });
}
export function undismiss(id: string, reason: Reason) {
  const all = dismissed.get();
  dismissed.set({ ...all, [id]: (all[id] ?? []).filter((r) => r !== reason) });
}

const MONTH = 30 * 24 * 3600 * 1000;

export function reasonFor(e: Entry, now: number): Reason | null {
  if (!e.result) return "result";
  if (isVague(e.result)) return "stronger";
  const hasProof = Boolean(e.proofs?.length || e.context?.where || e.context?.seenBy?.length || e.confidential);
  if (features.evidenceNudge && !hasProof && now - workDate(e).getTime() < MONTH) return "proof";
  return null;
}

export function useInbox(now: number) {
  const entries = useEntries();
  const gone = useDismissed();
  const groups: Record<Reason, Entry[]> = { result: [], stronger: [], proof: [] };
  if (!now) return { groups, total: 0 };
  for (const e of entries) {
    const r = reasonFor(e, now);
    if (r && !(gone[e.id] ?? []).includes(r)) groups[r].push(e);
  }
  // Without the Inbox tab, the badge counts one thing only: wins that still need a result.
  const total = features.inbox ? groups.result.length + groups.stronger.length + groups.proof.length : groups.result.length;
  return { groups, total };
}
