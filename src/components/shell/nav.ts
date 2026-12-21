import { features } from "@/lib/features";
import { Award, CalendarDays, Clock, FileText, Inbox, List, Sun, UserRound, type LucideIcon } from "lucide-react";

export type Section = { href: string; label: string; icon: LucideIcon; key: string; match: (path: string) => boolean };

/** Three places. Every screen belongs to one, so the dock always shows where you are. */
export const sections: Section[] = [
  { href: "/", label: "Today", icon: Sun, key: "t", match: (p) => p === "/" || p.startsWith("/hours") },
  { href: "/history", label: "Record", icon: FileText, key: "r", match: (p) => p.startsWith("/history") || p.startsWith("/recap") || p.startsWith("/inbox") || p.startsWith("/review-pack") },
  { href: "/settings", label: "You", icon: UserRound, key: "y", match: (p) => p.startsWith("/settings") },
];

export type SubTab = { href: string; label: string; icon: LucideIcon };

/** Views inside a place, shown as a segmented switch under the page title. */
export const subTabs: Record<string, SubTab[]> = {
  today: [
    { href: "/", label: "List", icon: List },
    { href: "/hours", label: "Hours", icon: Clock },
  ],
  record: [
    { href: "/history", label: "All wins", icon: FileText },
    ...(features.inbox ? [{ href: "/inbox", label: "Inbox", icon: Inbox }] : []),
    { href: "/recap", label: "Recap", icon: CalendarDays },
    { href: "/review-pack", label: "Review", icon: Award },
  ],
};
