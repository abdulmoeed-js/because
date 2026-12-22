import { becauseSentence } from "@/lib/polish";
import { countSince, startOfQuarter, type Counter } from "@/lib/counter-store";
import { dayKey } from "@/lib/days";
import { workDay } from "@/lib/work-time";
import { proofTypeLabel, type Entry, type ProofType } from "@/lib/types";

/**
 * Review pack: a review-ready summary of a period, built on the device from the record (no AI, nothing sent).
 * Confidential wins are left out of every section and only counted.
 */
export type ReviewPack = {
  period: string;
  stats: { wins: number; withResult: number; withEvidence: number; quotes: number };
  highlights: string[];
  themes: { type: ProofType; label: string; items: string[] }[];
  quotes: { text: string; who: string }[];
  numbers: string[];
  leftOut: number;
};

const score = (e: Entry) =>
  (e.result ? 3 : 0) + (e.result?.length ?? 0) / 40 + (e.proofs?.length ?? 0) * 2 + (e.proofs?.some((p) => p.kind === "quote") ? 2 : 0) + (e.context ? 1 : 0);

export function buildReviewPack(entries: Entry[], counters: Counter[], now: Date): ReviewPack {
  const start = startOfQuarter(now);
  const since = start.toISOString();
  const all = entries.filter((e) => workDay(e) >= dayKey(start) && workDay(e) <= dayKey(now));
  const open = all.filter((e) => !e.confidential);
  const f = (d: Date) => d.toLocaleDateString("en", { month: "short", year: "numeric" });

  const themes = (Object.keys(proofTypeLabel) as ProofType[])
    .map((type) => ({ type, label: proofTypeLabel[type], items: open.filter((e) => e.proofType === type && e.result).map(becauseSentence) }))
    .filter((t) => t.items.length);

  const quotes = open.flatMap((e) => (e.proofs ?? []).filter((p) => p.kind === "quote" && p.text).map((p) => ({ text: p.text!, who: p.speakerRole || "A colleague" })));

  return {
    period: `${f(start)} – ${f(now)}`,
    stats: {
      wins: all.length,
      withResult: all.filter((e) => e.result).length,
      withEvidence: all.filter((e) => e.proofs?.length || e.context).length,
      quotes: quotes.length,
    },
    highlights: [...open].filter((e) => e.result).sort((a, b) => score(b) - score(a)).slice(0, 3).map(becauseSentence),
    themes,
    quotes,
    numbers: counters.map((c) => ({ label: c.label, n: countSince(c, since) })).filter((c) => c.n > 0).map((c) => `${c.label}: ${c.n}`),
    leftOut: all.length - open.length,
  };
}
