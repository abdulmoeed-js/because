import { dayKey } from "./days";
import { proofTypeLabel, type Entry, type ProofType } from "./types";
import { byWorkTime, workDay } from "./work-time";
import type { WeekRecap } from "./recap-store";

/**
 * Plain facts about the person's own record: what they did, when, and what kind of impact it had.
 * Nothing here is a score, a target or a comparison, and nothing leaves the device.
 */
export type Span = { from: string; to: string }; // day keys, `to` is the first day after

export const monthSpan = (now: Date, back = 0): Span => ({
  from: dayKey(new Date(now.getFullYear(), now.getMonth() - back, 1)),
  to: dayKey(new Date(now.getFullYear(), now.getMonth() - back + 1, 1)),
});
export const monthTitle = (now: Date, back = 0) => new Date(now.getFullYear(), now.getMonth() - back, 1).toLocaleDateString("en", { month: "long", year: "numeric" });

export const within = (entries: Entry[], s: Span) => entries.filter((e) => workDay(e) >= s.from && workDay(e) < s.to);

export const backedUp = (e: Entry) => Boolean(e.proofs?.length || e.context?.where || e.context?.seenBy?.length);

/** Wins starred as the best win in a weekly review. */
export const starredIds = (recaps: Record<string, WeekRecap>) => new Set(Object.values(recaps).flatMap((r) => (r.topId ? [r.topId] : [])));

/** How much of the story is filled in (result, proof), used only to order wins. Never shown. */
const detail = (e: Entry) => (e.result ? 4 : 0) + (backedUp(e) ? 2 : 0) + (e.proofs?.some((p) => p.kind === "quote") ? 1 : 0);

/** The person's own weekly picks first, then the wins with the fullest story, newest first. Confidential wins stay out. */
export function bestWins(entries: Entry[], starred: Set<string>, limit: number) {
  return entries
    .filter((e) => !e.confidential && e.result)
    .sort((a, b) => Number(starred.has(b.id)) - Number(starred.has(a.id)) || detail(b) - detail(a) || byWorkTime(a, b))
    .slice(0, limit);
}

export type ProofGroup = { type: ProofType | "none"; wins: Entry[]; open: number };

/** Can take a link or quote and has nothing behind it yet. */
export const needsProof = (e: Entry) => !e.confidential && !backedUp(e);

/**
 * The Proof board: wins by kind of proof, each kind led by its best backed-up win. Kinds with the most proof come
 * first and wins without a kind come last. `open` counts the wins that could still use a link or quote.
 */
export function proofBoard(entries: Entry[]) {
  const groupOf = (type: ProofGroup["type"]): ProofGroup => {
    const wins = entries
      .filter((e) => (e.proofType ?? "none") === type)
      .sort((a, b) => Number(backedUp(b)) - Number(backedUp(a)) || detail(b) - detail(a) || byWorkTime(a, b));
    return { type, wins, open: wins.filter(needsProof).length };
  };
  const all = (Object.keys(proofTypeLabel) as ProofType[]).map(groupOf);
  const backed = (g: ProofGroup) => g.wins.filter(backedUp).length;
  const groups = all.filter((g) => g.wins.length).sort((a, b) => backed(b) - backed(a) || b.wins.length - a.wins.length);
  const none = groupOf("none");
  return { groups: none.wins.length ? [...groups, none] : groups, missing: all.filter((g) => !g.wins.length).map((g) => g.type as ProofType) };
}

/** Wins per kind of proof, biggest first. Wins without a kind are counted in `other`. */
export function byKind(entries: Entry[]) {
  const kinds = (Object.keys(proofTypeLabel) as ProofType[])
    .map((type) => ({ type, label: proofTypeLabel[type], n: entries.filter((e) => e.proofType === type).length }))
    .filter((k) => k.n > 0)
    .sort((a, b) => b.n - a.n);
  return { kinds, other: entries.filter((e) => !e.proofType).length };
}
