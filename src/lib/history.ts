"use client";

import { useSyncExternalStore } from "react";
import { localValue } from "./local-value";
import { recordDeleted } from "./tombstones";
import { startOfWeek } from "./entry-store";
import { startOfQuarter } from "./counter-store";
import { becauseSentence } from "./polish";

import { proofTypeLabel, type Entry, type ProofType } from "./types";

/** History filters. All on this device; the same shape becomes a saved view in the database at sign-up. */
export type Period = "week" | "month" | "quarter" | "last_quarter" | "year" | "all";
export type Status = "has_proof" | "needs_result" | "confidential";
export type Filter = { q: string; period: Period; status: Status[]; types: ProofType[]; said: string[]; roles?: string[] };
export type Layout = "list" | "board" | "calendar";
export type SavedFilter = { id: string; name: string; filter: Filter; layout?: Layout };

export const EMPTY_FILTER: Filter = { q: "", period: "all", status: [], types: [], said: [] };
export const periodLabel: Record<Period, string> = {
  week: "This week",
  month: "This month",
  quarter: "This quarter",
  last_quarter: "Last quarter",
  year: "This year",
  all: "All time",
};
export const statusLabel: Record<Status, string> = { has_proof: "Has proof", needs_result: "Needs a result", confidential: "Confidential" };

function range(p: Period, now: Date): [string, string] {
  const end = "9999";
  switch (p) {
    case "week":
      return [startOfWeek(now).toISOString(), end];
    case "month":
      return [new Date(now.getFullYear(), now.getMonth(), 1).toISOString(), end];
    case "quarter":
      return [startOfQuarter(now).toISOString(), end];
    case "last_quarter": {
      const s = startOfQuarter(now);
      return [new Date(s.getFullYear(), s.getMonth() - 3, 1).toISOString(), s.toISOString()];
    }
    case "year":
      return [new Date(now.getFullYear(), 0, 1).toISOString(), end];
    default:
      return ["", end];
  }
}

const hasProof = (e: Entry) => Boolean(e.proofs?.length || e.context?.where || e.context?.seenBy?.length);
const saidBy = (e: Entry) => (e.proofs ?? []).filter((p) => p.kind === "quote" && p.speakerRole).map((p) => p.speakerRole!);

export function applyFilter(entries: Entry[], f: Filter, now = new Date()) {
  const [from, to] = range(f.period, now);
  const q = f.q.trim().toLowerCase();
  return entries.filter((e) => {
    if (e.loggedAt < from || e.loggedAt >= to) return false;
    if (f.status.includes("has_proof") && !hasProof(e)) return false;
    if (f.status.includes("needs_result") && e.result) return false;
    if (f.status.includes("confidential") && !e.confidential) return false;
    if (f.types.length && (!e.proofType || !f.types.includes(e.proofType))) return false;
    if (f.said.length && !saidBy(e).some((r) => f.said.includes(r))) return false;
    if (f.roles?.length && !f.roles.includes(e.roleId ?? "main")) return false;
    if (q) {
      const hay = [e.did, e.result, ...(e.proofs ?? []).map((p) => `${p.text ?? ""} ${p.url ?? ""} ${p.unit ?? ""}`)].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** Speaker roles that appear in any quote, for the "Who said it" filter. */
export const speakersIn = (entries: Entry[]) => [...new Set(entries.flatMap(saidBy))].sort();

export const isEmptyFilter = (f: Filter) => !f.q.trim() && f.period === "all" && !f.status.length && !f.types.length && !f.said.length && !f.roles?.length;

export function describeFilter(f: Filter) {
  const parts = [periodLabel[f.period]];
  f.status.forEach((s) => parts.push(statusLabel[s]));
  f.types.forEach((t) => parts.push(proofTypeLabel[t]));
  if (f.said.length) parts.push(`Said by ${f.said.join(", ")}`);
  if (f.roles?.length) parts.push(`${f.roles.length} ${f.roles.length === 1 ? "role" : "roles"}`);
  if (f.q.trim()) parts.push(`"${f.q.trim()}"`);
  return parts.join(" · ");
}

/** Group newest-first entries by their week (Monday). */
export function groupByWeek(entries: Entry[]) {
  const groups: { key: string; start: Date; items: Entry[] }[] = [];
  for (const e of entries) {
    const start = startOfWeek(new Date(e.loggedAt));
    const key = start.toISOString();
    const g = groups.at(-1);
    if (g && g.key === key) g.items.push(e);
    else groups.push({ key, start, items: [e] });
  }
  return groups;
}

export function weekTitle(start: Date) {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const f = (d: Date, y = false) => d.toLocaleDateString("en", { month: "short", day: "numeric", ...(y ? { year: "numeric" } : {}) });
  return `${f(start)} – ${f(end, start.getFullYear() !== new Date().getFullYear())}`;
}

// Saved filters
const saved = localValue<SavedFilter[]>("because.filters.v1", []);
export const useSavedFilters = () => useSyncExternalStore(saved.subscribe, saved.get, () => saved.fallback);
export const savedFilters = {
  add(name: string, filter: Filter, layout: Layout = "list") {
    const s: SavedFilter = { id: crypto.randomUUID(), name: name.trim().slice(0, 40) || describeFilter(filter), filter, layout };
    saved.set([...saved.get(), s].slice(-8));
    return s;
  },
  remove(id: string) {
    recordDeleted(id);
    saved.set(saved.get().filter((s) => s.id !== id));
  },
};

// Export
/** One plain-language proof line. Confidential entries export the one line only. */
function proofLine(e: Entry) {
  if (e.confidential) return "";
  const bits: string[] = [];
  for (const p of e.proofs ?? []) {
    if (p.kind === "link" && p.url) bits.push(`Link: ${p.url}`);
    if (p.kind === "quote" && p.text) bits.push(`"${p.text}"${p.speakerRole ? ` (${p.speakerRole})` : ""}`);
    if (p.kind === "count" && p.count != null) bits.push(`${p.count} ${p.unit ?? ""}`.trim());
    if (p.kind === "screenshot") bits.push("Screenshot (kept on my device)");
  }
  if (e.context?.where) bits.push(`Where: ${e.context.where}`);
  if (e.context?.seenBy?.length) bits.push(`Seen by: ${e.context.seenBy.join(", ")}`);
  return bits.join(" · ");
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export function toMarkdown(entries: Entry[], f: Filter) {
  const out = [`# My record`, ``, `_${describeFilter(f)} · ${entries.length} ${entries.length === 1 ? "win" : "wins"}_`, ``];
  for (const g of groupByWeek(entries)) {
    out.push(`## ${weekTitle(g.start)}`, ``);
    for (const e of g.items) {
      const meta = [day(e.loggedAt), e.proofType ? proofTypeLabel[e.proofType] : "", proofLine(e)].filter(Boolean).join(" · ");
      out.push(`- **${becauseSentence(e)}**`, `  ${meta}`);
    }
    out.push(``);
  }
  return out.join("\n");
}

/** CSV-safe cell: quoted, and cells that start like a formula are prefixed so spreadsheets don't run them. */
const cell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
};

export function toCsv(entries: Entry[]) {
  const head = ["logged_at", "did", "result", "because_sentence", "proof_type", "proof", "confidential"];
  const rows = entries.map((e) => [e.loggedAt, e.did, e.result, becauseSentence(e), e.proofType ? proofTypeLabel[e.proofType] : "", proofLine(e), e.confidential ? "yes" : "no"].map(cell).join(","));
  return "\uFEFF" + [head.join(","), ...rows].join("\r\n");
}

export function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Everything Because keeps on this device, as one JSON file. */
export function allLocalData() {
  const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), app: "Because" };
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (!k.startsWith("because.")) continue;
    try {
      data[k.replace(/^because\./, "")] = JSON.parse(localStorage.getItem(k)!);
    } catch {
      data[k] = localStorage.getItem(k);
    }
  }
  return data;
}

export function deleteAllLocalData() {
  Object.keys(localStorage).filter((k) => k.startsWith("because.")).forEach((k) => localStorage.removeItem(k));
  indexedDB.deleteDatabase("because-proof");
}


