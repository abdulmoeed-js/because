"use client";

import { useSyncExternalStore } from "react";
import { startOfQuarter, type Counter } from "@/lib/counter-store";
import { dayKey } from "@/lib/days";
import { hostOf } from "@/lib/proof";
import { backedUp, bestWins, within, type Span } from "@/lib/insights";
import { localValue } from "@/lib/local-value";
import { becauseSentence } from "@/lib/polish";
import { proofTypeLabel, type Entry, type ProofType } from "@/lib/types";
import { workDate } from "@/lib/work-time";

/**
 * Review pack: the wins a person picked for a period, in their order, with what people said and their numbers.
 * Built on the device from the record: no AI, nothing sent, nothing made up. Confidential wins stay out unless the
 * person picks one, and then only its one line is used.
 */
export type PackPeriod = "quarter" | "last_quarter" | "year" | "last_year";
export const packPeriodLabel: Record<PackPeriod, string> = { quarter: "This quarter", last_quarter: "Last quarter", year: "This year", last_year: "Last year" };

export type PackInfo = { span: Span; title: string; key: string };

export function packInfo(p: PackPeriod, now: Date): PackInfo {
  if (p === "year" || p === "last_year") {
    const y = now.getFullYear() - (p === "last_year" ? 1 : 0);
    return { span: { from: `${y}-01-01`, to: `${y + 1}-01-01` }, title: String(y), key: String(y) };
  }
  const q = startOfQuarter(now);
  const start = p === "quarter" ? q : new Date(q.getFullYear(), q.getMonth() - 3, 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 3, 1);
  const last = new Date(start.getFullYear(), start.getMonth() + 2, 1);
  const month = (d: Date) => d.toLocaleDateString("en", { month: "short" });
  return { span: { from: dayKey(start), to: dayKey(end) }, title: `${month(start)} – ${month(last)} ${start.getFullYear()}`, key: `${start.getFullYear()}-Q${start.getMonth() / 3 + 1}` };
}

/** How many wins the pack starts with. The person can add or remove any. */
const STARTER = 8;

/** Picked win ids in order, per period. null means "back to the suggested wins", kept so a sync doesn't undo it. */
const picks = localValue<Record<string, string[] | null>>("because.review-pack.v1", {});
export const usePackPicks = () => useSyncExternalStore(picks.subscribe, picks.get, () => picks.fallback);
export const setPackPicks = (key: string, ids: string[] | null) => picks.set({ ...picks.get(), [key]: ids });

/** The wins in the pack, in order: the person's own picks, or their best told wins until they change something. */
export function packWins(entries: Entry[], span: Span, ids: string[] | null | undefined, starred: Set<string>): Entry[] {
  const all = within(entries, span);
  if (!ids) return bestWins(all, starred, STARTER);
  const byId = new Map(all.map((e) => [e.id, e]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export type ReviewPack = {
  stats: { n: number; label: string }[];
  wins: { id: string; text: string; date: string; links: { url: string; label: string }[] }[];
  quotes: { text: string; who: string }[];
  kinds: { type: ProofType; label: string; wins: number[] }[];
  numbers: { label: string; n: number }[];
};

export function buildReviewPack(wins: Entry[], counters: Counter[], span: Span): ReviewPack {
  const proofs = (e: Entry) => (e.confidential ? [] : (e.proofs ?? []));
  const quotes = wins.flatMap((e) => proofs(e).filter((p) => p.kind === "quote" && p.text).map((p) => ({ text: p.text!.replace(/^["\u201C]+|["\u201D]+$/g, ""), who: p.speakerRole || "A colleague" })));
  return {
    stats: [
      { n: wins.length, label: wins.length === 1 ? "win" : "wins" },
      { n: wins.filter((e) => e.result).length, label: "say what changed" },
      { n: wins.filter(backedUp).length, label: "with proof" },
      { n: quotes.length, label: quotes.length === 1 ? "quote" : "quotes" },
    ],
    wins: wins.map((e) => ({
      id: e.id,
      text: becauseSentence(e),
      date: workDate(e).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" }),
      links: proofs(e).filter((p) => p.kind === "link" && p.url).map((p) => ({ url: p.url!, label: hostOf(p.url!) })),
    })),
    quotes,
    kinds: (Object.keys(proofTypeLabel) as ProofType[])
      .map((type) => ({ type, label: proofTypeLabel[type], wins: wins.flatMap((e, i) => (e.proofType === type ? [i + 1] : [])) }))
      .filter((k) => k.wins.length),
    numbers: counters
      .map((c) => ({ label: c.label, n: c.ticks.filter((t) => dayKey(new Date(t)) >= span.from && dayKey(new Date(t)) < span.to).length }))
      .filter((c) => c.n > 0),
  };
}

/** Because, paid once: unlocks every review pack for good. Shown as "coming soon" until checkout exists. */
export const FULL_PRICE = "$7.99";

/** The last line of every pack, so a reader knows what it is. */
export const PACK_NOTE = "Written by me from my own work log. Because does not check it.";

export const kindLine = (k: ReviewPack["kinds"][number]) => `${k.wins.length === 1 ? "win" : "wins"} ${k.wins.join(", ")}`;

export function packToText(title: string, p: ReviewPack) {
  const part = (head: string, lines: string[]) => (lines.length ? [`${head}\n${lines.join("\n")}`] : []);
  return [
    title,
    ...part("My wins", p.wins.map((w, i) => `${i + 1}. ${w.text}${w.links.map((l) => ` ${l.url}`).join("")}`)),
    ...part("What people said", p.quotes.map((q) => `• "${q.text}" (${q.who})`)),
    ...part("Kinds of wins", p.kinds.map((k) => `• ${k.label}: ${kindLine(k)}`)),
    ...part("By the numbers", p.numbers.map((n) => `• ${n.label}: ${n.n}`)),
    PACK_NOTE,
  ].join("\n\n");
}
