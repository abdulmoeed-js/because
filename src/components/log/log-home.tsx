"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Flame, Sparkles } from "lucide-react";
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
import { fadeUp, spring } from "@/lib/motion";
import { noteVisit } from "@/lib/activation";

/** Counters appear once someone has logged a few wins, so day one stays about the first win. */
const COUNTERS_AFTER = 3;

/**
 * Today: summary, week strip, one-line capture, the Friday card when due, this week's wins by day, then counters.
 * Before the first win it shows only the box and an example, so day one is about one thing.
 */
export function LogHome() {
  const now = useClock();
  const entries = useEntries();
  const recaps = useRecaps();
  const [day, setDay] = useState<string | null>(null);
  const [helper, setHelper] = useState<Entry[] | null>(null);
  useEffect(() => noteVisit(), []);

  // Dates are read only on the client (now > 0), so prerendering stays deterministic.
  const today = now ? dayKey(new Date(now)) : "";
  const weekStart = now ? startOfWeek(new Date(now)) : null;
  const thisWeek = weekStart ? entries.filter((e) => e.loggedAt >= weekStart.toISOString()) : [];
  const counts: Record<string, number> = {};
  for (const e of thisWeek) counts[dayKey(e.loggedAt)] = (counts[dayKey(e.loggedAt)] ?? 0) + 1;
  const todayCount = counts[today] ?? 0;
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
      />

      {weekStart && entries.length > 0 && <WeekStrip weekStart={weekStart} today={today} counts={counts} selected={day} onSelect={setDay} />}

      <Composer onNeedsResult={(list) => setHelper(list)} />

      {now > 0 && entries.length === 0 && <SampleWin />}

      {entries.length > 0 && <RecapCard now={now} weekCount={thisWeek.length} />}

      {entries.length > 0 && <section aria-labelledby="wins" className="flex flex-col gap-1">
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
        {shown.length === 0 ? (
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
      </section>}

      <AnimatePresence initial={false}>
        {entries.length >= COUNTERS_AFTER && (
          <motion.div key="counters" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
            <Counters />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </div>
  );
}

/** First run: one example of a good win, so a new person sees the shape before they type. */
function SampleWin() {
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-3 rounded-[var(--radius-card)] border-[1.5px] border-dashed border-accent bg-accent-soft/50 p-4 desktop:p-5">
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-page px-2.5 py-1 text-[13px] font-semibold text-accent-strong">
        <Sparkles className="size-3.5" strokeWidth={2} aria-hidden /> Example
      </span>
      <p className="text-[17px] font-semibold leading-snug text-accent-ink">
        Because I rebuilt the intake form, new joiners finish onboarding in 2 days, not 5.
      </p>
      <p className="text-[14px] text-ink-600">
        Write what you did, then what changed because of it. Small things count. Your first win shows up here.
      </p>
    </motion.div>
  );
}
