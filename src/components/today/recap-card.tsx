"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarCheck } from "lucide-react";
import { recapDue, useRecaps, useReminder } from "@/lib/recap-store";
import { spring } from "@/lib/motion";

/** Friday recap prompt, shown in the stream once this week's reminder time has passed. Never floats over content. */
export function RecapCard({ now }: { now: number }) {
  const recaps = useRecaps();
  const reminder = useReminder();
  const due = Boolean(now) && recapDue(recaps, reminder, new Date(now));
  return (
    <AnimatePresence initial={false}>
      {due && (
        <motion.div key="recap" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
          <Link href="/recap" className="group flex items-center gap-3 rounded-[20px] bg-accent-ink p-3.5 text-white transition-shadow hover:shadow-[0_12px_32px_rgba(34,16,74,0.35)]">
            <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 0.8, delay: 0.6, repeat: 2, repeatDelay: 3 }} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink">
              <CalendarCheck className="size-5" strokeWidth={1.75} aria-hidden />
            </motion.span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] font-semibold">It&apos;s recap time</span>
              <span className="text-[13px] text-white/80">Two minutes to turn this week into proof.</span>
            </span>
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
