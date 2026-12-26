"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Clock, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { AddWinBox } from "@/components/log/win-sheet";
import { TrustNote } from "@/components/today/trust-note";
import { ViewLink } from "@/components/today/view-link";
import { WeekPicker } from "@/components/today/week-picker";
import { WinsCaptured } from "@/components/today/wins-captured";
import { RecapCard } from "@/components/today/recap-card";
import { EntryRow } from "@/components/log/entry-row";
import { Counters } from "@/components/counters/counters";
import { ResultHelper } from "@/components/result-helper/result-helper";
import type { Entry } from "@/lib/types";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { useShowCounters } from "@/lib/hours-store";
import { useClock } from "@/lib/use-clock";
import { dayKey, dayTitle, longDay } from "@/lib/days";
import { countByDay, inWeek, workDay } from "@/lib/work-time";
import { fadeUp, spring } from "@/lib/motion";
import { noteVisit } from "@/lib/activation";

/**
 * Today: the date, wins captured, this week by day, then the wins. The add box shows only while today is empty,
 * because "Add win" is always in the dock. Earlier weeks are in Record. Counters show if switched on in Settings.
 */
export function LogHome({ onHours }: { onHours: () => void }) {
  const now = useClock();
  const entries = useEntries();
  const showCounters = useShowCounters();
  const [day, setDay] = useState<string | null>(null);
  const [helper, setHelper] = useState<Entry[] | null>(null);
  useEffect(() => noteVisit(), []);

  // Dates are read only on the client (now > 0), so prerendering stays deterministic.
  const today = now ? dayKey(new Date(now)) : "";
  const monday = now ? startOfWeek(new Date(now)) : null;
  const counts = countByDay(entries);
  const week = monday ? inWeek(entries, monday) : [];
  const shown = day ? week.filter((e) => workDay(e) === day) : week;
  const groups: { key: string; items: Entry[] }[] = [];
  for (const e of shown) {
    const k = workDay(e);
    const g = groups.find((x) => x.key === k);
    if (g) g.items.push(e);
    else groups.push({ key: k, items: [e] });
  }
  const earlierCount = entries.length - week.length;
  const emptyToday = now > 0 && !counts[today] && (!day || day === today);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Today"
        eyebrow={now ? longDay(new Date(now)) : <span className="invisible">Loading</span>}
        summary={now ? entries.length ? <WinsCaptured count={counts[today] ?? 0} when="today" /> : "Save what you did, one line at a time." : <span className="invisible">Loading</span>}
      />

      {entries.length > 0 && <RecapCard now={now} weekCount={week.length} />}

      {monday && entries.length > 0 && (
        <>
          <WeekPicker weekStart={monday} today={today} counts={counts} selected={day} onSelect={(k) => setDay(day === k ? null : k)} />
          <ViewLink icon={Clock} onClick={onHours}>See my day by hour</ViewLink>
        </>
      )}

      {emptyToday && <AddWinBox />}
      {now > 0 && entries.length === 0 && <SampleWin />}

      {monday && entries.length > 0 && (
        <section aria-labelledby="wins" className="flex flex-col gap-3">
          <div className={clsx("flex items-center justify-between gap-2", !day && "sr-only")}>
            <h2 id="wins" className="text-[15px] font-semibold text-ink">{day ? dayTitle(day, new Date(now)) : "Wins by day"}</h2>
            {day && (
              <button type="button" onClick={() => setDay(null)} className="min-h-11 rounded-full px-3 text-[15px] font-semibold text-accent-strong hover:bg-accent-soft">
                Show whole week
              </button>
            )}
          </div>
          {day && day !== today && shown.length === 0 && <p className="text-[15px] text-ink-600">No wins that day.</p>}
          <div className="flex flex-col gap-4 empty:hidden">
            {groups.map((g) => (
              <motion.div key={g.key} role="group" aria-label={dayTitle(g.key, new Date(now))} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={spring}>
                {!day && g.key !== today && <h3 className="pb-1.5 pt-1 text-[15px] font-semibold text-accent-strong">{dayTitle(g.key, new Date(now))}</h3>}
                <ul className="flex flex-col gap-2">
                  <AnimatePresence>
                    {g.items.map((e, i) => <EntryRow key={e.id} index={i} entry={e} onFixResult={(x) => setHelper([x])} />)}
                  </AnimatePresence>
                </ul>
              </motion.div>
            ))}
          </div>
          <TrustNote count={entries.length} />
          {earlierCount > 0 && (
            <Link href="/history" className="group inline-flex min-h-11 w-fit items-center gap-1.5 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">
              {earlierCount} earlier {earlierCount === 1 ? "win" : "wins"} in your Record
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2} aria-hidden />
            </Link>
          )}
        </section>
      )}

      {showCounters && <Counters />}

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
      <p className="text-[15px] text-ink-600">
        Write what you did, then what changed because of it. Small things count. Your first win shows up here.
      </p>
    </motion.div>
  );
}
