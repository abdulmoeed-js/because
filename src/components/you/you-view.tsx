"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import clsx from "clsx";
import { ChevronDown, ClipboardCopy, Lock, PenLine, Trophy } from "lucide-react";
import { toast } from "sonner";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card, IconRing } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Activity } from "@/components/you/activity";
import { BestWinList } from "@/components/you/best-win-list";
import { KindBars } from "@/components/you/kind-bars";
import { track } from "@/lib/analytics";
import { cheer } from "@/lib/cheer";
import { startOfQuarter } from "@/lib/counter-store";
import { dayKey } from "@/lib/days";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { bestWins, byKind, milestones, monthSpan, starredIds, weeklyActivity, within } from "@/lib/insights";
import { fadeUp, spring } from "@/lib/motion";
import { becauseSentence } from "@/lib/polish";
import { useRecaps } from "@/lib/recap-store";
import { useClock } from "@/lib/use-clock";
import { inWeek, workDay } from "@/lib/work-time";

type Range = "quarter" | "year" | "all";
const RANGES: { id: Range; label: string }[] = [
  { id: "quarter", label: "This quarter" },
  { id: "year", label: "This year" },
  { id: "all", label: "All time" },
];

/** What your work says about you at a glance: totals and best wins. Activity, kinds of impact and milestones wait behind "See more". No scores. */
export function YouView() {
  const now = useClock();
  const entries = useEntries();
  const recaps = useRecaps();
  const [range, setRange] = useState<Range>("quarter");
  const [more, setMore] = useState(false);
  if (!now) return <PageSkeleton />;

  const today = new Date(now);
  const from = range === "quarter" ? dayKey(startOfQuarter(today)) : range === "year" ? `${today.getFullYear()}-01-01` : "";
  const starred = starredIds(recaps);
  const best = bestWins(entries.filter((e) => workDay(e) >= from), starred, 3);
  const { kinds, other } = byKind(entries);
  const reached = milestones(entries, recaps);
  const stats = [
    { n: entries.length, label: entries.length === 1 ? "win in total" : "wins in total" },
    { n: within(entries, monthSpan(today)).length, label: "this month" },
    { n: inWeek(entries, startOfWeek(today)).length, label: "this week" },
  ];

  function copy() {
    navigator.clipboard.writeText(best.map((e) => `• ${becauseSentence(e)}`).join("\n")).then(
      () => { track("best_wins_copied", { count: best.length, range }); cheer.copied(); },
      () => toast("Couldn't copy. Try again?"),
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="You" tabs="you" />
      {entries.length === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <Trophy className="size-6 text-accent-strong" strokeWidth={1.75} aria-hidden />
          <p className="text-[17px] font-bold">Your progress starts with one win.</p>
          <p className="text-[15px] text-ink-600">Small things count. Add one and this page fills itself in.</p>
          <Link href="/#new" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-[15px] font-bold text-accent-ink">Add a win</Link>
        </Card>
      ) : (
        <motion.div variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
          <dl className="grid grid-cols-3 gap-2 tablet:gap-3">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse justify-end gap-1 rounded-[20px] bg-surface p-3 tablet:p-4">
                <dt className="text-[13px] font-semibold text-ink-600">{s.label}</dt>
                <dd className="text-[28px] font-bold leading-none tabular text-accent-strong"><AnimatedNumber value={s.n} /></dd>
              </div>
            ))}
          </dl>

          <Card className="flex flex-col gap-3">
            <h2 className="text-[17px] font-bold">Your best wins</h2>
            <Segmented label="Best wins from" options={RANGES} value={range} onChange={setRange} />
            {best.length ? <BestWinList wins={best} starred={starred} brief /> : <p className="text-[15px] text-ink-600">No wins with a result here yet. Try a longer period, or <Link href="/history" className="font-semibold text-accent-strong underline underline-offset-4">add a result to a win</Link>.</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="button" aria-label="Copy these wins" onClick={copy} disabled={!best.length}><ClipboardCopy className="size-4" strokeWidth={1.75} aria-hidden /> Copy</Button>
              <Link href="/review" className="inline-flex h-12 items-center gap-2 rounded-full bg-chip px-5 text-base font-semibold text-ink transition-colors hover:bg-pressed"><PenLine className="size-4" strokeWidth={1.75} aria-hidden /> Write my review</Link>
            </div>
          </Card>

          <section className="flex flex-col gap-2">
            <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-1 text-[15px] font-semibold text-accent-strong">
              {more ? "See less" : "See more"}
              <ChevronDown className={clsx("size-4 transition-transform", more && "rotate-180")} strokeWidth={2} aria-hidden />
            </button>
            <AnimatePresence initial={false}>
              {more && (
                <motion.div key="more" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="flex flex-col gap-4 overflow-hidden">
                <Card className="flex flex-col gap-3">
                  <h2 className="text-[17px] font-bold">Last 12 weeks</h2>
                  <Activity weeks={weeklyActivity(entries, today)} />
                </Card>

                {kinds.length > 0 && (
                  <Card className="flex flex-col gap-3">
                    <h2 className="text-[17px] font-bold">Kinds of impact</h2>
                    <KindBars kinds={kinds} other={other} />
                  </Card>
                )}

                <Card className="flex flex-col gap-3">
                  <h2 className="text-[17px] font-bold">Milestones</h2>
                  <ol className="grid gap-3 tablet:grid-cols-2">
                    {reached.map((m) => (
                      <li key={m.id} className="group flex items-center gap-3">
                        <IconRing><Trophy className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
                        <span className="flex min-w-0 flex-col">
                          <span className="text-[15px] font-semibold text-ink">{m.label}</span>
                          <time dateTime={dayKey(m.at)} className="text-[13px] text-ink-600">{m.at.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}</time>
                        </span>
                      </li>
                    ))}
                  </ol>
                </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
          <p className="flex items-center gap-1.5 text-[13px] text-ink-600"><Lock className="size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> Only you see this page. Because never scores you.</p>
        </motion.div>
      )}
    </div>
  );
}
