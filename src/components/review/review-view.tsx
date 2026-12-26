"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyMonth, MonthMore } from "@/components/review/month-facts";
import { ReviewDraft, type ReviewPeriod } from "@/components/review/review-draft";
import { WeekReview } from "@/components/review/week-review";
import { PageHeader } from "@/components/shell/page-header";
import { Segmented } from "@/components/ui/segmented";
import { PageSkeleton } from "@/components/ui/skeleton";
import { addDays, dayKey } from "@/lib/days";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { monthSpan, monthTitle, within } from "@/lib/insights";
import { fadeUp } from "@/lib/motion";
import { weekKey, weekRange } from "@/lib/recap-store";
import { useClock } from "@/lib/use-clock";
import { workDay } from "@/lib/work-time";

type Period = "week" | "month";

/**
 * One place to look back, edit and copy. Week: one screen to finish, then a message to send. Month: five answers
 * already written from the wins, with the rest of the month folded below. The period is in the address, so reminder
 * links open the week (/review?period=week) and a plain /review opens the month.
 */
export function ReviewView() {
  const now = useClock();
  const entries = useEntries();
  const period: Period = useSearchParams().get("period") === "week" ? "week" : "month";
  const [back, setBack] = useState(0); // months before this one
  if (!now) return <PageSkeleton />;

  const today = new Date(now);
  const monday = startOfWeek(today);
  const span = monthSpan(today, back);
  const info: ReviewPeriod =
    period === "week"
      ? { span: { from: dayKey(monday), to: dayKey(addDays(monday, 7)) }, title: weekRange(today), key: `week-${weekKey(today)}`, kind: "week" }
      : { span, title: monthTitle(today, back), key: `month-${span.from.slice(0, 7)}`, kind: back === 0 ? "month" : back === 1 ? "last_month" : "earlier" };
  const empty = within(entries, span).length === 0;
  // Last month is always open, so an answer written there can be found again.
  const hasOlder = back === 0 || entries.some((e) => workDay(e) < span.from);
  const arrow = "flex size-11 items-center justify-center rounded-full text-accent-strong transition-colors hover:bg-accent-soft disabled:opacity-40";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Review" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Review period" options={[{ id: "week", label: "Week" }, { id: "month", label: "Month" }]} value={period} onChange={(p: Period) => window.history.replaceState(null, "", p === "week" ? "/review?period=week" : "/review")} />
        {period === "month" && (
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous month" disabled={!hasOlder} onClick={() => setBack(back + 1)} className={arrow}><ChevronLeft className="size-5" aria-hidden /></button>
            <h2 aria-live="polite" className="min-w-36 text-center text-[15px] font-semibold text-ink">{info.title}</h2>
            <button type="button" aria-label="Next month" disabled={back === 0} onClick={() => setBack(back - 1)} className={arrow}><ChevronRight className="size-5" aria-hidden /></button>
          </div>
        )}
      </div>

      <motion.div key={info.key} variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
        {period === "week" ? (
          <WeekReview info={info} />
        ) : (
          <>
            {empty && <EmptyMonth />}
            <ReviewDraft info={info} folded={empty} />
            <MonthMore span={span} />
          </>
        )}
      </motion.div>
    </div>
  );
}
