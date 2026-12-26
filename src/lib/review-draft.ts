"use client";

import { useSyncExternalStore } from "react";
import { bestWins } from "./insights";
import { localValue } from "./local-value";
import { becauseSentence } from "./polish";
import type { Entry } from "./types";

/**
 * A review that writes itself: five questions, answered from saved wins with plain templates (no AI, nothing sent).
 * It only repeats what the person wrote. Where the record has no answer, it leaves the question open with a
 * starter to tap, and never makes one up. Confidential wins stay out.
 */
export type QuestionId = "well" | "hard" | "learned" | "impact" | "next";
export const QUESTIONS: { id: QuestionId; title: string; empty: string; starters: string[] }[] = [
  { id: "well", title: "What went well?", empty: "Nothing saved for this one yet. What are you glad you got done?", starters: ["Finished ", "Helped ", "Improved "] },
  { id: "hard", title: "What challenges did you overcome?", empty: "None of your wins mention a problem. Was anything harder than it looked?", starters: ["Fixed ", "Kept going when ", "Found a way around "] },
  { id: "learned", title: "What did you learn?", empty: "Only you know this one. A single line is enough.", starters: ["I learned that ", "Next time I will ", "I got better at "] },
  { id: "impact", title: "What changed because of your work?", empty: "Say what changed on a win and it shows up here.", starters: ["Because of my work, ", "My team could ", "Customers now "] },
  { id: "next", title: "What should you focus on next?", empty: "What do you want to do more of, or finish?", starters: ["Finish ", "Keep improving ", "Ask for help with "] },
];

export type Draft = Record<QuestionId, string>;

const HARD = /\b(fix(ed)?|solved|resolved|unblocked|recovered|escalat\w*|delay\w*|broken|bugs?|issues?|problems?|urgent|upset|outage|risk)\b/i;
const LEARNED = /\b(learn(ed|t)?|studied|course|workshop|certificat\w*|figured out|researched|for the first time)\b/i;

const upper = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const stop = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
const bullets = (lines: string[]) => lines.map((l) => `• ${l}`).join("\n");
const didSoThat = (e: Entry) => stop(upper(e.result ? `${e.did}, so that ${e.result}` : e.did));

export function buildDraft(entries: Entry[], starred: Set<string>): Draft {
  const open = entries.filter((e) => !e.confidential);
  const learned = open.filter((e) => LEARNED.test(`${e.did} ${e.result}`)).slice(0, 3);
  const hard = open.filter((e) => !learned.includes(e) && (e.proofType === "prevented" || HARD.test(e.did))).slice(0, 3);
  const rest = open.filter((e) => !learned.includes(e) && !hard.includes(e));
  // Best told wins first, then the ones that still need a result.
  const well = [...bestWins(rest, starred, 3), ...rest.filter((e) => !e.result)].slice(0, 3);
  const impact = bestWins(open, starred, 3);
  const unfinished = open.filter((e) => !e.result).slice(0, 2);
  return {
    well: bullets(well.map((e) => stop(upper(e.did)))),
    hard: bullets(hard.map(didSoThat)),
    learned: bullets(learned.map(didSoThat)),
    impact: bullets(impact.map(becauseSentence)),
    next: bullets(unfinished.map((e) => `Follow up on what changed after this: ${stop(e.did)}`)),
  };
}

export function draftToText(title: string, d: Draft, format: "plain" | "md") {
  const parts = QUESTIONS.filter((q) => d[q.id].trim()).map((q) => {
    const body = d[q.id].trim();
    return format === "md" ? `## ${q.title}\n\n${body.replace(/^• ?/gm, "- ")}` : `${q.title}\n${body}`;
  });
  return [format === "md" ? `# ${title}` : title, ...parts].join("\n\n");
}

/**
 * Only edited answers are stored, one per question and period ("2026-12:well"), plus messages
 * edited before copying, one per span and day ("message:week:2026-12-25"), so untouched ones keep
 * following the record. null means "back to my wins" and is kept so a sync doesn't bring the old edit back.
 */
const edits = localValue<Record<string, string | null>>("because.reviews.v1", {});
export const useReviewEdits = () => useSyncExternalStore(edits.subscribe, edits.get, () => edits.fallback);
export const editKey = (period: string, q: QuestionId) => `${period}:${q}`;
export const setReviewEdit = (key: string, text: string | null) => edits.set({ ...edits.get(), [key]: text });
