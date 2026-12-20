"use client";

import { useSyncExternalStore } from "react";
import { markTouched, onExternalChange } from "./local-value";

/**
 * Role packs: pre-written suggestions (free to serve, no AI).
 * "did" starters complete the "I did" field; "result" starters complete "So that".
 * Plain, simple English on purpose so people who are not confident in English can tap instead of type.
 */
export type RoleId =
  | "general"
  | "operations"
  | "support"
  | "engineering"
  | "design"
  | "sales"
  | "admin"
  | "project"
  | "hr"
  | "teacher";

export type RolePack = { id: RoleId; label: string; did: string[]; result: string[] };

const shared = {
  did: ["Helped ", "Fixed ", "Finished ", "Led a meeting on ", "Trained ", "Wrote ", "Reviewed ", "Flagged a risk about "],
  result: [
    "the team saved time",
    "the deadline didn't slip",
    "my manager thanked me",
    "another team now uses it",
    "we made a decision faster",
    "a customer stayed happy",
  ],
};

export const rolePacks: RolePack[] = [
  { id: "general", label: "General", ...shared },
  {
    id: "operations",
    label: "Operations",
    did: ["Fixed a broken process for ", "Set up ", "Sorted out a delay with ", "Updated the tracker for ", "Coordinated ", ...shared.did],
    result: ["the launch date held", "the team stopped doing it by hand", "nothing got missed", "we cut the wait from days to hours", ...shared.result],
  },
  {
    id: "support",
    label: "Customer support",
    did: ["Resolved an escalated ticket for ", "Answered ", "Wrote a help article on ", "Calmed down an upset customer about ", "Spotted a repeating issue with ", ...shared.did],
    result: ["the customer stayed", "it didn't reach my manager", "fewer people asked the same question", "the product team fixed the bug", ...shared.result],
  },
  {
    id: "engineering",
    label: "Engineering",
    did: ["Reviewed a pull request for ", "Fixed a bug in ", "Shipped ", "Wrote tests for ", "Improved the speed of ", "Helped a teammate with ", ...shared.did],
    result: ["the release shipped on time", "the bug didn't reach customers", "the page loads faster", "the team can ship with less risk", ...shared.result],
  },
  {
    id: "design",
    label: "Design",
    did: ["Designed ", "Ran a user test on ", "Cleaned up the design system for ", "Gave feedback on ", ...shared.did],
    result: ["users finished the task faster", "engineers built it without questions", "the team chose a clear direction", ...shared.result],
  },
  {
    id: "sales",
    label: "Sales",
    did: ["Booked a meeting with ", "Followed up with ", "Closed ", "Built a proposal for ", "Shared feedback from a client about ", ...shared.did],
    result: ["the deal moved to the next stage", "the client renewed", "the product team added it to the plan", ...shared.result],
  },
  {
    id: "admin",
    label: "Admin / EA",
    did: ["Planned ", "Booked travel for ", "Organised the calendar for ", "Prepared notes for ", "Handled ", ...shared.did],
    result: ["the event ran smoothly", "my manager had more free time", "nobody double-booked", ...shared.result],
  },
  {
    id: "project",
    label: "Project manager",
    did: ["Unblocked ", "Ran the planning for ", "Wrote the plan for ", "Aligned teams on ", ...shared.did],
    result: ["the project stayed on track", "the teams agreed on one plan", "we avoided rework", ...shared.result],
  },
  {
    id: "hr",
    label: "HR / People",
    did: ["Onboarded ", "Hired ", "Ran a session on ", "Resolved a team issue about ", ...shared.did],
    result: ["the new hire felt ready in week one", "the role was filled faster", "the team worked better together", ...shared.result],
  },
  {
    id: "teacher",
    label: "Teaching",
    did: ["Taught a lesson on ", "Helped a student with ", "Marked ", "Planned ", ...shared.did],
    result: ["students understood it better", "the class scores went up", "a parent thanked me", ...shared.result],
  },
];

const ROLE_KEY = "because.role.v1";
const listeners = new Set<() => void>();
onExternalChange(ROLE_KEY, () => listeners.forEach((l) => l()));

export const roleStore = {
  get(): RoleId {
    if (typeof window === "undefined") return "general";
    return (window.localStorage.getItem(ROLE_KEY) as RoleId) ?? "general";
  },
  set(id: RoleId) {
    window.localStorage.setItem(ROLE_KEY, id);
    markTouched(ROLE_KEY);
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useRole(): RolePack {
  const id = useSyncExternalStore(roleStore.subscribe, roleStore.get, () => "general" as RoleId);
  return rolePacks.find((p) => p.id === id) ?? rolePacks[0];
}

/**
 * Tap-to-complete: with an empty field show starters; while typing show starters that
 * continue what was typed (case-insensitive prefix match), so a tap finishes the phrase.
 */
export function suggestFor(options: string[], typed: string, limit = 6): string[] {
  const t = typed.trimStart().toLowerCase();
  if (!t) return options.slice(0, limit);
  return options.filter((o) => o.toLowerCase().startsWith(t) && o.length > t.length).slice(0, limit);
}
