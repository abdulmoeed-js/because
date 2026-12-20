"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Flame } from "lucide-react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { PageHeader } from "@/components/shell/page-header";
import { Composer } from "@/components/today/composer";
import { WeekStrip } from "@/components/today/week-strip";
import { RecapCard } from "@/components/today/recap-card";
import { EntryRow } from "@/components/log/entry-row";
import { Counters } from "@/components/counters/counters";
import { ResultHelper } from "@/components/result-helper/result-helper";
import type { Entry } from "@/lib/types";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { streak, useRecaps } from "@/lib/recap-store";
import { useClock } from "@/lib/use-clock";
import { dayKey, dayTitle } from "@/lib/days";
import { fadeUp, pop, spring } from "@/lib/motion";

/** Today: summary, week strip, one-line capture, the Friday card when due, counters, then this week's wins by day. */
export function LogHome() {
  const now = useClock();
  const entries = useEntries();
  const recaps = useRecaps();
  const [day, setDay] = useState<string | null>(null);
  const [helper, setHelper] = useState<Entry[] | null>(null);

  // Dates are read only on the client (now > 0), so prerendering stays deterministic.
  const today = now ? dayKey(new Date(now)) : "";
  const weekStart = now ? startOfWeek(new Date(now)) : null;
  const thisWeek = weekStart ? entries.filter((e) => e.loggedAt >= weekStart.toISOString()) : [];
  const counts: Record<string, number> = {};
  for (const e of thisWeek) counts[dayKey(e.loggedAt)] = (counts[dayKey(e.loggedAt)] ?? 0) + 1;
  const todayCount = counts[today] ?? 0;
  const needsResult = entries.filter((e) => !e.result);
  const run = now ? streak(recaps, new Date(now)) : 0;

  const shown = day ? thisWeek.filter((e) => dayKey(e.loggedAt) === day) : thisWeek;
  const groups: { key: string; items: Entry[] }[] = [];
  for (const e of shown) {
    const k = dayKey(e.loggedAt);
    const g = groups.find((x) => x.key === k);
    if (g) g.items.push(e);
    else groups.push({ key: k, items: [e] });
  }
  const earlierCount = entries.length - thisWeek.length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Today"
        tabs="today"
        summary={
          now ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1" aria-live="polite">
              <span>{new Date(now).toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" })}</span>
              <span aria-hidden>·</span>
              <span className="font-semibold text-ink"><AnimatedNumber value={todayCount} /> {todayCount === 1 ? "win" : "wins"} today</span>
              {run > 0 && (
                <>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent-strong"><Flame className="size-4" strokeWidth={2} aria-hidden /><AnimatedNumber value={run} />-week streak</span>
                </>
              )}
            </span>
          ) : (
            <span className="invisible">Loading</span>
          )
        }
        actions={
          <AnimatePresence>
            {needsResult.length > 0 && (
              <motion.button
                type="button"
                key="needs"
                variants={pop}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, scale: 0.8 }}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setHelper(needsResult)}
                className="min-h-10 rounded-full bg-warning-soft px-3.5 text-[13px] font-semibold text-warning-ink tabular transition-[filter] hover:brightness-95"
              >
                {needsResult.length} need a result · Fix {needsResult.length === 1 ? "it" : "them"}
              </motion.button>
            )}
          </AnimatePresence>
        }
      />

      {weekStart && <WeekStrip weekStart={weekStart} today={today} counts={counts} selected={day} onSelect={setDay} />}

      <Composer onNeedsResult={(list) => setHelper(list)} />

      <RecapCard now={now} />

      <motion.div layout transition={spring}>
        <Counters />
      </motion.div>

      <section aria-labelledby="wins" className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h2 id="wins" className="text-[15px] font-semibold text-ink">
            {day ? dayTitle(day, new Date(now)) : "This week"}
            <span className="ml-1.5 font-medium text-ink-600 tabular">· {shown.length} {shown.length === 1 ? "win" : "wins"}</span>
          </h2>
          {day && (
            <button type="button" onClick={() => setDay(null)} className="min-h-10 rounded-full px-3 text-[13px] font-semibold text-accent-strong hover:bg-accent-soft">
              Show whole week
            </button>
          )}
        </div>
        {entries.length === 0 ? (
          <motion.div variants={fadeUp} initial="hidden" animate="show" className="mt-1 rounded-[var(--radius-action)] border-[1.5px] border-dashed border-accent bg-accent-soft/60 p-6 text-center">
            <p className="font-semibold text-accent-ink">Your first win goes here.</p>
            <p className="mt-1 text-sm text-ink-600">Small things count. If it changed something for someone, it&apos;s a result.</p>
          </motion.div>
        ) : shown.length === 0 ? (
          <p className="py-3 text-[15px] text-ink-600">{day ? "Nothing logged that day." : "Nothing yet this week. One line is enough."}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {groups.map((g) => (
              <motion.div key={g.key} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={spring}>
                {!day && <h3 className="pb-0.5 pt-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-accent-strong">{dayTitle(g.key, new Date(now))}</h3>}
                <ul className="flex flex-col">
                  <AnimatePresence>
                    {g.items.map((e, i) => <EntryRow key={e.id} index={i} entry={e} onFixResult={(x) => setHelper([x])} />)}
                  </AnimatePresence>
                </ul>
              </motion.div>
            ))}
          </div>
        )}
        {earlierCount > 0 && (
          <Link href="/history" className="group mt-2 inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-accent-strong hover:bg-accent-soft">
            {earlierCount} earlier {earlierCount === 1 ? "win" : "wins"} in your Record
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2} aria-hidden />
          </Link>
        )}
      </section>

      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </div>
  );
}
