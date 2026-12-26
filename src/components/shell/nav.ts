import { Award, FileText, Sun, UserRound, type LucideIcon } from "lucide-react";

export type Section = { href: string; label: string; icon: LucideIcon; key: string; match: (path: string) => boolean };

/** Three places. Every screen but You belongs to one, so the dock always shows where you are. */
export const sections: Section[] = [
  { href: "/", label: "Today", icon: Sun, key: "t", match: (p) => p === "/" || p.startsWith("/hours") },
  { href: "/history", label: "Record", icon: FileText, key: "r", match: (p) => p.startsWith("/history") || p.startsWith("/inbox") },
  { href: "/review?period=week", label: "Review", icon: Award, key: "v", match: (p) => p.startsWith("/review") || p.startsWith("/recap") },
];

/** Reminder, role, plan and data. An icon at the top, because nobody needs it every day. */
export const you: Section = { href: "/settings", label: "You", icon: UserRound, key: "y", match: (p) => p.startsWith("/settings") || p.startsWith("/you") };
