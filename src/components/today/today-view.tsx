"use client";

import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Clock, List } from "lucide-react";
import clsx from "clsx";
import { HoursView } from "@/components/hours/hours-view";
import { LogHome } from "@/components/log/log-home";
import { setTodayView, useTodayView, type TodayView as View } from "@/lib/hours-store";
import { spring } from "@/lib/motion";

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

  const toggle = <TodaySwitch value={view} onChange={change} />;
  return view === "hours" ? <HoursView toggle={toggle} /> : <LogHome toggle={toggle} />;
}

const views: { id: View; label: string; Icon: typeof List }[] = [
  { id: "wins", label: "Wins", Icon: List },
  { id: "hours", label: "Hours", Icon: Clock },
];

function TodaySwitch({ value, onChange }: { value: View; onChange: (v: View) => void }) {
  return (
    <div role="group" aria-label="Show today as" className="flex flex-none rounded-full bg-chip p-1">
      {views.map(({ id, label, Icon }) => {
        const on = value === id;
        return (
          <button key={id} type="button" aria-pressed={on} onClick={() => onChange(id)} className={clsx("relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors", on ? "text-accent-ink" : "text-ink-600 hover:text-ink")}>
            {on && <motion.span layoutId="today-view-pill" transition={spring} className="absolute inset-0 rounded-full bg-accent" aria-hidden />}
            <Icon className="relative size-4" strokeWidth={1.75} aria-hidden />
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
