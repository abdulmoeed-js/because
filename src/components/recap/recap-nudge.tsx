"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarCheck } from "lucide-react";
import { recapDue, useRecaps, useReminder } from "@/lib/recap-store";
import { useClock } from "@/lib/use-clock";
import { spring } from "@/lib/motion";

/** In-app nudge on the Log screen once this week's reminder time has passed. */
export function RecapNudge() {
  const now = useClock();
  const recaps = useRecaps();
  const reminder = useReminder();
  const due = Boolean(now) && recapDue(recaps, reminder, new Date(now));
  return (
    <AnimatePresence>
      {due && (
        <motion.div key="nudge" initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
          <Link href="/recap" className="group flex items-center gap-3 rounded-[20px] bg-accent-ink p-4 text-white">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink"><CalendarCheck className="size-5" strokeWidth={1.75} aria-hidden /></span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] font-semibold">It&apos;s recap time</span>
              <span className="text-[13px] text-white/75">Two minutes to turn this week into proof.</span>
            </span>
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
