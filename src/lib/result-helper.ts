import type { RoleId } from "./role-packs";

/** Ready-made pieces for the result helper. Plain words, past tense, no numbers invented. */
export type Who = { id: string; label: string; subject: string };
export const whoOptions = (role: RoleId): Who[] => {
  const all: Who[] = [
    { id: "team", label: "My team", subject: "my team" },
    { id: "manager", label: "My manager", subject: "my manager" },
    { id: "customer", label: "A customer", subject: "a customer" },
    { id: "other", label: "Another team", subject: "another team" },
    { id: "company", label: "The company", subject: "the company" },
    { id: "me", label: "Me", subject: "I" },
  ];
  // Customer-facing roles see customers first.
  if (role === "support" || role === "sales") return [all[2], ...all.filter((w) => w.id !== "customer")];
  if (role === "teacher") return [{ id: "students", label: "My students", subject: "my students" }, ...all.filter((w) => w.id !== "customer")];
  return all;
};

export const changeOptions = [
  "saved time",
  "avoided a problem",
  "made a decision faster",
  "hit the deadline",
  "got unblocked",
  "could start sooner",
  "had a better experience",
  "didn't have to redo work",
];

export const sizeOptions = ["about an hour", "about a day", "about a week", "for the whole team", "for every customer"];

export function buildResult(who?: Who, change?: string, size?: string) {
  if (!who || !change) return "";
  return `${who.subject} ${change}${size ? ` ${size.startsWith("for") ? size : `(${size})`}` : ""}`;
}

/** A result that says little: very short, or only filler words. */
export function isVague(result: string) {
  const t = result.trim().toLowerCase();
  if (!t) return false;
  const words = t.split(/\s+/);
  return words.length < 3 || /^(it )?(helped|done|good|fine|ok|okay|worked|finished|completed)\.?$/.test(t);
}
