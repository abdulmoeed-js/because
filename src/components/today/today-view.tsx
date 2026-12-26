"use client";

import { usePathname, useRouter } from "next/navigation";
import { HoursView } from "@/components/hours/hours-view";
import { LogHome } from "@/components/log/log-home";
import { setTodayView, useTodayView, type TodayView as View } from "@/lib/hours-store";

/** Today: the wins list, or the day hour by hour for people who switched to it. Links to /hours always show the hours. */
export function TodayView({ hours = false }: { hours?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const saved = useTodayView();
  const view: View = hours ? "hours" : saved;

  function change(v: View) {
    setTodayView(v);
    if (path !== "/") router.replace("/");
    window.scrollTo({ top: 0 });
  }

  return view === "hours" ? <HoursView onWins={() => change("wins")} /> : <LogHome onHours={() => change("hours")} />;
}
