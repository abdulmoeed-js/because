"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import clsx from "clsx";
import { KindBars } from "@/components/review/kind-bars";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCounters } from "@/lib/counter-store";
import { dayKey } from "@/lib/days";
import { useEntries } from "@/lib/entry-store";
import { byKind, within, type Span } from "@/lib/insights";
import { spring } from "@/lib/motion";
import { openWinForm } from "@/lib/win-form";

/** Nothing saved in this month. */
export function EmptyMonth() {
  return (
    <Card className="flex flex-col items-start gap-3">
      <p className="text-[17px] font-bold">No wins saved for this month.</p>
      <p className="text-[15px] text-ink-600">Remember something? Add it now and pick the day you did it.</p>
      <Button type="button" onClick={() => openWinForm()}>Add a win</Button>
    </Card>
  );
}

/** The rest of the month, for when you want it: kinds of wins and counters. */
export function MonthMore({ span }: { span: Span }) {
  const wins = within(useEntries(), span);
  const counters = useCounters();
  const [open, setOpen] = useState(false);
  const { kinds, other } = byKind(wins);
  const ticks = counters
    .map((c) => ({ label: c.label, n: c.ticks.filter((t) => dayKey(t) >= span.from && dayKey(t) < span.to).length }))
    .filter((c) => c.n > 0);
  if (!kinds.length && !ticks.length) return null;

  return (
    <section className="flex flex-col gap-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-1 text-[15px] font-semibold text-accent-strong">
        More about this month
        <ChevronDown className={clsx("size-4 transition-transform", open && "rotate-180")} strokeWidth={2} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="more" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="flex flex-col gap-4 overflow-hidden">
            {kinds.length > 0 && (
              <Card className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Kinds of wins</h3>
                <KindBars kinds={kinds} other={other} />
              </Card>
            )}
            {ticks.length > 0 && (
              <Card className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Counters</h3>
                <div className="flex flex-wrap gap-2">
                  {ticks.map((t) => <span key={t.label} className="rounded-full bg-chip px-3 py-1.5 text-[15px] text-ink tabular"><b>{t.n}</b> {t.label.toLowerCase()}</span>)}
                </div>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
