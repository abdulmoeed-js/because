"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarCheck } from "lucide-react";
import { recapDue, useRecaps, useReminder } from "@/lib/recap-store";
import clsx from "clsx";
import { spring } from "@/lib/motion";

/**
 * Recap prompt in the stream: only once this week's reminder time has passed AND the week has a win.
 * It is bold on the reminder day itself and quiet on the days after, so it never outshouts the box.
 */
export function RecapCard({ now, weekCount }: { now: number; weekCount: number }) {
  const recaps = useRecaps();
  const reminder = useReminder();
  const due = Boolean(now) && weekCount > 0 && recapDue(recaps, reminder, new Date(now));
  const bold = due && new Date(now).getDay() === reminder.day;
  return (
    <AnimatePresence initial={false}>
      {due && (
        <motion.div key="recap" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
          <Link href="/recap" className={clsx(
              "group flex items-center gap-3 rounded-[20px] p-3.5 transition-shadow",
              bold ? "bg-accent-ink text-white hover:shadow-[0_12px_32px_rgba(34,16,74,0.35)]" : "bg-accent-soft text-accent-ink hover:shadow-[0_10px_24px_rgba(75,42,156,0.14)]",
            )}>
            <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 0.8, delay: 0.6, repeat: 2, repeatDelay: 3 }} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink">
              <CalendarCheck className="size-5" strokeWidth={1.75} aria-hidden />
            </motion.span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] font-semibold">{bold ? "It's recap time" : "Your week is ready to recap"}</span>
              <span className={clsx("text-[13px]", bold ? "text-white/80" : "text-ink-600")}>
                {weekCount} {weekCount === 1 ? "win" : "wins"} this week. Two minutes to turn them into proof.
              </span>
            </span>
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
