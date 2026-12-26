"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Flame, Sparkles } from "lucide-react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { PageHeader } from "@/components/shell/page-header";
import { AddWinBox } from "@/components/log/win-sheet";
import { WeekPicker } from "@/components/today/week-picker";
import { WinsCaptured } from "@/components/today/wins-captured";
import { RecapCard } from "@/components/today/recap-card";
import { EntryRow } from "@/components/log/entry-row";
import { Counters } from "@/components/counters/counters";
import { ResultHelper } from "@/components/result-helper/result-helper";
import type { Entry } from "@/lib/types";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { streak, useRecaps } from "@/lib/recap-store";
import { useClock } from "@/lib/use-clock";
import { dayKey, dayTitle, longDay } from "@/lib/days";
import { countByDay, inWeek, workDay } from "@/lib/work-time";
import { fadeUp, spring } from "@/lib/motion";
import { noteVisit } from "@/lib/activation";

/** Counters appear once someone has logged a few wins, so day one stays about the first win. */
const COUNTERS_AFTER = 3;

/**
 * Today: date and wins captured, the box that opens the add form, the Friday card when due, a week of wins by day (any week), then counters.
 * Before the first win it shows only the box and an example, so day one is about one thing.
 */
export function LogHome({ toggle }: { toggle: React.ReactNode }) {
  const now = useClock();
  const entries = useEntries();
  const recaps = useRecaps();
  const [day, setDay] = useState<string | null>(null);
  const [week, setWeek] = useState<Date | null>(null); // null: this week
  const [helper, setHelper] = useState<Entry[] | null>(null);
  useEffect(() => noteVisit(), []);

  // Dates are read only on the client (now > 0), so prerendering stays deterministic.
  const today = now ? dayKey(new Date(now)) : "";
  const thisMonday = now ? startOfWeek(new Date(now)) : null;
  const weekStart = week ?? thisMonday;
  const isThisWeek = !week || (thisMonday && dayKey(week) === dayKey(thisMonday));
  const thisWeek = thisMonday ? inWeek(entries, thisMonday) : [];
  const counts = countByDay(entries);
  const run = now ? streak(recaps, new Date(now)) : 0;

  const inView = weekStart ? inWeek(entries, weekStart) : [];
  const shown = day ? inView.filter((e) => workDay(e) === day) : inView;
  const groups: { key: string; items: Entry[] }[] = [];
  for (const e of shown) {
    const k = workDay(e);
    const g = groups.find((x) => x.key === k);
    if (g) g.items.push(e);
    else groups.push({ key: k, items: [e] });
  }
  const earlierCount = entries.length - thisWeek.length;

  function pickWeek(monday: Date) {
    setWeek(monday);
    setDay(null);
  }
  function jumpTo(key: string) {
    setWeek(startOfWeek(new Date(`${key}T12:00:00`)));
    setDay(key);
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Today"
        actions={entries.length > 0 && toggle}
        eyebrow={now ? longDay(new Date(now)) : <span className="invisible">Loading</span>}
        summary={
          now ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {entries.length ? <WinsCaptured count={counts[today] ?? 0} when="today" /> : <span>Keep proof of your impact, one line at a time.</span>}
              {run > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-accent-strong"><Flame className="size-4" strokeWidth={2} aria-hidden /><span><AnimatedNumber value={run} />-week streak</span></span>
              )}
            </span>
          ) : (
            <span className="invisible">Loading</span>
          )
        }
      />

      <AddWinBox />

      {now > 0 && entries.length === 0 && <SampleWin />}

      {entries.length > 0 && <RecapCard now={now} weekCount={thisWeek.length} />}

      {weekStart && entries.length > 0 && <section aria-labelledby="wins" className="flex flex-col gap-3">
        <WeekPicker weekStart={weekStart} today={today} counts={counts} selected={day} onSelect={(k) => setDay(day === k ? null : k)} onWeek={pickWeek} onJump={jumpTo} />
        <div className={clsx("flex items-center justify-between gap-2", !day && "sr-only")}>
          <h2 id="wins" className="text-[15px] font-semibold text-ink">
            {day ? dayTitle(day, new Date(now)) : "Wins by day"}
            {day && <span className="ml-1.5 font-medium text-ink-600 tabular">· {shown.length} {shown.length === 1 ? "win" : "wins"}</span>}
          </h2>
          {day && (
            <button type="button" onClick={() => setDay(null)} className="min-h-10 rounded-full px-3 text-[14px] font-semibold text-accent-strong hover:bg-accent-soft">
              Show whole week
            </button>
          )}
        </div>
        {shown.length === 0 ? (
          <p className="py-3 text-[15px] text-ink-600">{day ? "No wins that day." : isThisWeek ? "No wins yet this week. One line is enough." : "No wins that week."}</p>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map((g) => (
              <motion.div key={g.key} role="group" aria-label={dayTitle(g.key, new Date(now))} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={spring}>
                {!day && g.key !== today && <h3 className="pb-1.5 pt-1 text-[13px] font-semibold uppercase tracking-[0.04em] text-accent-strong">{dayTitle(g.key, new Date(now))}</h3>}
                <ul className="flex flex-col gap-2">
                  <AnimatePresence>
                    {g.items.map((e, i) => <EntryRow key={e.id} index={i} entry={e} onFixResult={(x) => setHelper([x])} />)}
                  </AnimatePresence>
                </ul>
              </motion.div>
            ))}
          </div>
        )}
        {isThisWeek && earlierCount > 0 && (
          <Link href="/history" className="group inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-accent-strong hover:bg-accent-soft">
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
