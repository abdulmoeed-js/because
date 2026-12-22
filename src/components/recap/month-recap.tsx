"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, PenLine } from "lucide-react";
import { BestWinList } from "@/components/you/best-win-list";
import { KindBars } from "@/components/you/kind-bars";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useCounters } from "@/lib/counter-store";
import { dayKey } from "@/lib/days";
import { useEntries } from "@/lib/entry-store";
import { backedUp, bestWins, byKind, monthSpan, monthTitle, starredIds, within } from "@/lib/insights";
import { fadeUp } from "@/lib/motion";
import { useRecaps } from "@/lib/recap-store";
import { useClock } from "@/lib/use-clock";
import { workDay } from "@/lib/work-time";

/** The month at a glance: how many wins, the biggest ones, what kind of impact, and counters. Free for everyone. */
export function MonthRecap({ picker }: { picker: React.ReactNode }) {
  const now = useClock();
  const entries = useEntries();
  const counters = useCounters();
  const recaps = useRecaps();
  const [back, setBack] = useState(0);
  if (!now) return <PageSkeleton />;

  const today = new Date(now);
  const span = monthSpan(today, back);
  const wins = within(entries, span);
  const starred = starredIds(recaps);
  const best = bestWins(wins, starred, 3);
  const { kinds, other } = byKind(wins);
  const hasOlder = entries.some((e) => workDay(e) < span.from);
  const ticks = counters
    .map((c) => ({ label: c.label, n: c.ticks.filter((t) => dayKey(t) >= span.from && dayKey(t) < span.to).length }))
    .filter((c) => c.n > 0);
  const stats = [
    { n: wins.length, label: wins.length === 1 ? "win" : "wins" },
    { n: wins.filter((e) => e.result).length, label: "with a result" },
    { n: wins.filter(backedUp).length, label: "with proof" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Monthly recap" tabs="record" summary="What your month adds up to." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        {picker}
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Previous month" disabled={!hasOlder} onClick={() => setBack(back + 1)} className="flex size-11 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-pressed disabled:opacity-40"><ChevronLeft className="size-5" aria-hidden /></button>
          <h2 aria-live="polite" className="min-w-36 text-center text-[15px] font-semibold text-ink">{monthTitle(today, back)}</h2>
          <button type="button" aria-label="Next month" disabled={back === 0} onClick={() => setBack(back - 1)} className="flex size-11 items-center justify-center rounded-full bg-chip text-ink transition-colors hover:bg-pressed disabled:opacity-40"><ChevronRight className="size-5" aria-hidden /></button>
        </div>
      </div>

      <motion.div key={span.from} variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
        {wins.length === 0 ? (
          <Card className="flex flex-col items-start gap-3">
            <p className="text-[17px] font-bold">No wins saved for this month.</p>
            <p className="text-[15px] text-ink-600">Remember something? You can add it now and pick the day you did it.</p>
            <Link href="/#new" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-[15px] font-bold text-accent-ink">Add a win</Link>
          </Card>
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-2 tablet:gap-3">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse justify-end gap-1 rounded-[20px] bg-surface p-3 tablet:p-4">
                  <dt className="text-[13px] font-semibold text-ink-600">{s.label}</dt>
                  <dd className="text-[28px] font-bold leading-none tabular text-accent-strong"><AnimatedNumber value={s.n} /></dd>
                </div>
              ))}
            </dl>
            <Card className="flex flex-col gap-3">
              <h3 className="text-[17px] font-bold">Your biggest wins</h3>
              {best.length ? <BestWinList wins={best} starred={starred} /> : <p className="text-[15px] text-ink-600">Add a result to a win and it can show up here. <Link href="/history" className="font-semibold text-accent-strong underline underline-offset-4">Open your record</Link></p>}
            </Card>
            {kinds.length > 0 && (
              <Card className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Kinds of impact</h3>
                <KindBars kinds={kinds} other={other} />
              </Card>
            )}
            {ticks.length > 0 && (
              <Card className="flex flex-col gap-3">
                <h3 className="text-[17px] font-bold">Also this month</h3>
                <div className="flex flex-wrap gap-2">
                  {ticks.map((t) => <span key={t.label} className="rounded-full bg-chip px-3 py-1.5 text-[14px] text-ink tabular"><b>{t.n}</b> {t.label.toLowerCase()}</span>)}
                </div>
              </Card>
            )}
            <ReviewLink />
          </>
        )}
      </motion.div>
    </div>
  );
}

/** From a recap to the draft that is already written from it. */
export function ReviewLink() {
  return (
    <Link href="/review" className="group flex items-center gap-3 rounded-[20px] bg-accent p-4 text-accent-ink transition-shadow hover:shadow-[0_10px_24px_rgba(75,42,156,0.2)]">
      <span className="flex size-10 flex-none items-center justify-center rounded-full bg-page text-accent-strong"><PenLine className="size-5" strokeWidth={1.75} aria-hidden /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold">Your review draft is ready</span>
        <span className="text-[13px]">Five questions, already answered from your wins.</span>
      </span>
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden />
    </Link>
  );
}
