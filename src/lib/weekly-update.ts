"use client";

import { useSyncExternalStore } from "react";
import { localValue } from "./local-value";
import { becauseSentence } from "./polish";
import type { Entry } from "./types";

/**
 * Weekly update to a manager. Because never sends it: the person copies it or opens their own email app.
 * Only the one-line Because sentence goes in, so proof, quotes and confidential details stay private.
 */
export type UpdateFormat = "email" | "slack";
export type UpdatePrefs = { manager: string; format: UpdateFormat; sign: string };
export type UpdateDraft = { wins: Entry[]; counts: string[]; next: string; blockers: string; range: string } & UpdatePrefs;

export const MAX_WINS = 3;
const prefs = localValue<UpdatePrefs>("because.update.v1", { manager: "", format: "email", sign: "" });
export const useUpdatePrefs = () => useSyncExternalStore(prefs.subscribe, prefs.get, () => prefs.fallback);
export const setUpdatePrefs = (p: UpdatePrefs) => prefs.set(p);

/** Default picks: the top win first, then wins with a result, newest first. Confidential wins are never picked by default. */
export function defaultPicks(week: Entry[], topId?: string) {
  const ordered = week.filter((e) => !e.confidential).sort((a, b) => Number(b.id === topId) - Number(a.id === topId) || Number(Boolean(b.result)) - Number(Boolean(a.result)));
  return ordered.slice(0, MAX_WINS).map((e) => e.id);
}

export const subjectFor = (range: string) => `Weekly update: ${range}`;

export function draftText(d: UpdateDraft) {
  const lines = d.wins.map(becauseSentence);
  const name = d.manager.trim();
  if (d.format === "slack") {
    const out = [`*Weekly update (${d.range})*`, ...lines.map((l) => `• ${l}`)];
    if (d.counts.length) out.push(`• ${d.counts.join(", ")}`);
    if (d.next.trim()) out.push(``, `*Next week:* ${d.next.trim()}`);
    if (d.blockers.trim()) out.push(`*Need help with:* ${d.blockers.trim()}`);
    return out.join("\n");
  }
  const out = [name ? `Hi ${name},` : "Hi,", ``, `Here's a quick update on my week (${d.range}):`, ``, ...lines.map((l, i) => `${i + 1}. ${l}`)];
  if (d.counts.length) out.push(``, `Also this week: ${d.counts.join(", ")}.`);
  if (d.next.trim()) out.push(``, `Next week I'm focusing on: ${d.next.trim()}`);
  if (d.blockers.trim()) out.push(`Where I could use help: ${d.blockers.trim()}`);
  out.push(``, `Thanks,`, d.sign.trim() || "");
  return out.join("\n").trimEnd();
}

export const mailtoFor = (subject: string, body: string) => `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
