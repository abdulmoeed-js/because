"use client";

import { track as vercelTrack } from "@vercel/analytics";

/**
 * Product analytics. Cookieless (Vercel Web Analytics), no user id, and never any text the person wrote:
 * only event names and small flags/counts from this list. Matches PROJECT.md "Product analytics".
 */
type Events = {
  entry_saved: { has_result: boolean; has_proof: boolean; source: "log" | "hours" | "split" | "welcome"; count?: number };
  activated: { first_session: boolean; minutes: number };
  inbox_action: { reason: "result" | "stronger" | "proof"; action: "fix" | "done" };
  view_changed: { view: "list" | "proof" | "board" | "calendar" };
  suggestion_used: { field: "did" | "result" };
  result_added: { via: "helper" };
  polish_used: { source: "ai" | "template"; urdu: boolean };
  counter_tick: Record<string, never>;
  recap_done: { wins: number; streak: number };
  recap_skipped: Record<string, never>;
  reminder_changed: { day: number; email: boolean; push: boolean };
  export: { format: "md" | "csv" | "pdf" | "json"; count: number; filtered: boolean };
  update_copied: { via: "win" | "3days" | "week"; edited: boolean };
  review_exported: { format: "copy" | "md"; period: "week" | "month" | "last_month" | "earlier" };
  review_pack_exported: { format: "pdf" | "copy"; wins: number; period: "quarter" | "last_quarter" | "year" | "last_year" };
  review_ai_used: Record<string, never>;
  best_wins_copied: { count: number; range: "quarter" | "year" | "all" };
  proof_added: { kind: "link" | "quote"; via: "card" | "recap" | "board" | "paste" };
  /** Taps on "Tell us you want this". The name stays so older counts still line up. */
  pro_interest: { from: "plan" | "review_pack" };
  signin_started: { method: "email" | "google" };
  signin_done: { method: "email" | "google" };
  welcome_done: { role_set: boolean; email_reminder: boolean };
  sync_manual: Record<string, never>;
  signed_out: Record<string, never>;
  account_deleted: Record<string, never>;
};

export function track<K extends keyof Events>(name: K, props?: Events[K]) {
  try {
    vercelTrack(name, props as Record<string, string | number | boolean> | undefined);
  } catch {
    // Analytics must never break the app.
  }
}
