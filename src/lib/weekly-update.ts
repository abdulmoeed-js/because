"use client";

import { toast } from "sonner";
import { track } from "./analytics";
import { cheer } from "./cheer";
import { addDays, dayKey } from "./days";
import { startOfWeek } from "./entry-store";
import { becauseSentence } from "./polish";
import { workDay } from "./work-time";
import type { Entry } from "./types";

/**
 * Messages people paste into email, Slack or Teams. Because never sends anything itself.
 * One plain text fits every app, so there is no app to pick. Only the one-line Because sentences go in:
 * proof and quotes stay private, and confidential wins are never included.
 */
export const MAX_WINS = 3;

/** The best win first, then wins that say what changed, newest first. */
export function shareable(wins: Entry[], topId?: string) {
  return wins
    .filter((e) => !e.confidential)
    .sort((a, b) => Number(b.id === topId) - Number(a.id === topId) || Number(Boolean(b.result)) - Number(Boolean(a.result)))
    .slice(0, MAX_WINS);
}

export const winMessage = (e: Entry) => `Quick update: ${becauseSentence(e).replace(/^Because/, "because")}`;

export type MessageSpan = "3days" | "week";
export const MESSAGE_SPANS: { id: MessageSpan; label: string }[] = [
  { id: "3days", label: "Last 3 days" },
  { id: "week", label: "This week so far" },
];

const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/**
 * The wins a message covers, up to today, and the day it starts. "Last 3 days" means working days: a weekend day
 * counts only when it has a win, so on Monday the message still reaches back to Thursday.
 */
export function messageSpan(entries: Entry[], span: MessageSpan, today: Date) {
  const to = dayKey(today);
  let from = startOfWeek(today);
  if (span === "3days") {
    const worked = new Set(entries.map(workDay));
    from = today;
    for (let day = today, n = 0; n < 3; day = addDays(day, -1)) {
      if (isWeekend(day) && !worked.has(dayKey(day))) continue;
      from = day;
      n++;
    }
  }
  const start = dayKey(from);
  return { from, wins: entries.filter((e) => workDay(e) >= start && workDay(e) <= to) };
}

const short = (d: Date) => d.toLocaleDateString("en", { month: "short", day: "numeric" });

export function periodMessage(wins: Entry[], from: Date, today: Date) {
  if (!wins.length) return "";
  const end = from.getMonth() === today.getMonth() ? String(today.getDate()) : short(today);
  const range = dayKey(from) === dayKey(today) ? short(today) : `${short(from)} \u2013 ${end}`;
  return [`Hi, here\u2019s what I\u2019ve done (${range}):`, ...wins.map((e) => `\u2022 ${becauseSentence(e)}`)].join("\n");
}

/** Edits last for the day, so tomorrow's message starts from the latest wins again. */
export const messageEditKey = (span: MessageSpan, today: Date) => `message:${span}:${dayKey(today)}`;

/** Copies a message and says so. For one win the toast shows the text, because the page doesn't. */
export async function copyMessage(text: string, info: { via: "win" | MessageSpan; edited: boolean }) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    toast("Couldn't copy. Try again?");
    return;
  }
  track("update_copied", info);
  cheer.copied(info.via === "win" ? text : undefined);
}
