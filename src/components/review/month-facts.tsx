"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import clsx from "clsx";
import { BestWinList } from "@/components/you/best-win-list";
import { KindBars } from "@/components/you/kind-bars";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCounters } from "@/lib/counter-store";
import { dayKey } from "@/lib/days";
import { useEntries } from "@/lib/entry-store";
import { backedUp, bestWins, byKind, starredIds, within, type Span } from "@/lib/insights";
import { spring } from "@/lib/motion";
import { useRecaps } from "@/lib/recap-store";
import { openWinForm } from "@/lib/win-form";

/** How many wins the month holds, and how many are backed up. */
export function MonthStats({ span }: { span: Span }) {
  const wins = within(useEntries(), span);
  if (!wins.length)
    return (
      <Card className="flex flex-col items-start gap-3">
        <p className="text-[17px] font-bold">No wins saved for this month.</p>
        <p className="text-[15px] text-ink-600">Remember something? Add it now and pick the day you did it.</p>
        <Button type="button" onClick={() => openWinForm()}>Add a win</Button>
      </Card>
    );
  const stats = [
    { n: wins.length, label: wins.length === 1 ? "win" : "wins" },
    { n: wins.filter((e) => e.result).length, label: "with a result" },
    { n: wins.filter(backedUp).length, label: "with proof" },
  ];
  return (
    <dl className="grid grid-cols-3 gap-2 tablet:gap-3">
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse justify-end gap-1 rounded-[20px] bg-surface p-3 tablet:p-4">
          <dt className="text-[13px] font-semibold text-ink-600">{s.label}</dt>
          <dd className="text-[28px] font-bold leading-none tabular text-accent-strong"><AnimatedNumber value={s.n} /></dd>
        </div>
      ))}
    </dl>
  );
}

/** The rest of the month, for when you want it: biggest wins, kinds of impact and counters. */
export function MonthMore({ span }: { span: Span }) {
  const wins = within(useEntries(), span);
  const counters = useCounters();
  const starred = starredIds(useRecaps());
  const [open, setOpen] = useState(false);
  const best = bestWins(wins, starred, 3);
  const { kinds, other } = byKind(wins);
  const ticks = counters
    .map((c) => ({ label: c.label, n: c.ticks.filter((t) => dayKey(t) >= span.from && dayKey(t) < span.to).length }))
    .filter((c) => c.n > 0);
  if (!best.length && !kinds.length && !ticks.length) return null;

  return (
    <section className="flex flex-col gap-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-1 text-[15px] font-semibold text-accent-strong">
        More about this month
        <ChevronDown className={clsx("size-4 transition-transform", open && "rotate-180")} strokeWidth={2} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="more" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="flex flex-col gap-4 overflow-hidden">
            {best.length > 0 && (
              <Card className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Your biggest wins</h3>
                <BestWinList wins={best} starred={starred} />
              </Card>
            )}
            {kinds.length > 0 && (
              <Card className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Kinds of impact</h3>
                <KindBars kinds={kinds} other={other} />
              </Card>
            )}
            {ticks.length > 0 && (
              <Card className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Counters</h3>
                <div className="flex flex-wrap gap-2">
                  {ticks.map((t) => <span key={t.label} className="rounded-full bg-chip px-3 py-1.5 text-[14px] text-ink tabular"><b>{t.n}</b> {t.label.toLowerCase()}</span>)}
                </div>
              </Card>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
