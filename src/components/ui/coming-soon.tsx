"use client";

import { motion } from "motion/react";
import { fadeUp, spring } from "@/lib/motion";

/** Colourful placeholder for screens that ship in a later slice. */
export function ComingSoon({ title, blurb, icon, points }: { title: string; blurb: string; icon: React.ReactNode; points: string[] }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[32px] font-bold leading-[38px] tracking-[-0.015em]">{title}</h1>
      <motion.div variants={fadeUp} initial="hidden" animate="show" transition={spring} className="relative overflow-hidden rounded-[var(--radius-card)] bg-accent p-6 text-accent-ink desktop:p-10">
        <div aria-hidden className="absolute -right-10 -top-10 size-48 rounded-full bg-accent-soft/50" />
        <div aria-hidden className="absolute -bottom-16 right-24 size-32 rounded-full bg-accent-strong/15" />
        <span className="relative flex size-14 items-center justify-center rounded-2xl bg-page/80 text-accent-strong">
          {icon}
        </span>
        <p className="relative mt-4 max-w-md text-[20px] font-semibold">{blurb}</p>
        <span className="relative mt-3 inline-block rounded-full bg-accent-ink px-3 py-1 text-[13px] font-semibold text-white">Coming soon</span>
      </motion.div>
      <ul className="grid gap-3 tablet:grid-cols-3">
        {points.map((p, i) => (
          <motion.li key={p} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.08 * (i + 1) }} className="rounded-[var(--radius-action)] bg-accent-soft p-4 text-[15px] font-medium text-accent-ink">
            {p}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
