"use client";

import { usePathname, useRouter } from "next/navigation";
import { HoursView } from "@/components/hours/hours-view";
import { LogHome } from "@/components/log/log-home";
import { Segmented } from "@/components/ui/segmented";
import { setTodayView, useTodayView, type TodayView as View } from "@/lib/hours-store";

const VIEWS: { id: View; label: string }[] = [
  { id: "wins", label: "Wins" },
  { id: "hours", label: "Hours" },
];

/** Today: the wins list, or the day hour by hour for people who switched to it. Links to /hours always show the hours. */
export function TodayView({ hours = false }: { hours?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const saved = useTodayView();
  const view: View = hours ? "hours" : saved;

  function change(v: View) {
    setTodayView(v);
    if (path !== "/") router.replace("/");
  }

  const toggle = <Segmented label="Show today as" options={VIEWS} value={view} onChange={change} className="w-fit" />;
  return view === "hours" ? <HoursView toggle={toggle} /> : <LogHome toggle={toggle} />;
}

