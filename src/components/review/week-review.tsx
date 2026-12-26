"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, ClipboardCopy, Flame, Star } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Confetti } from "@/components/motion/confetti";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { ReviewDraft, type ReviewPeriod } from "@/components/review/review-draft";
import { MessageCard } from "@/components/update/message-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { track } from "@/lib/analytics";
import { cheer } from "@/lib/cheer";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { fadeUp, spring } from "@/lib/motion";
import { becauseSentence } from "@/lib/polish";
import { canSkip, recapStore, streak, useRecaps, weekKey } from "@/lib/recap-store";
import type { Entry } from "@/lib/types";
import { useClock } from "@/lib/use-clock";
import { openWinForm } from "@/lib/win-form";
import { inWeek, workDate, workStamp } from "@/lib/work-time";

/**
 * The week on one screen: read your wins, say what changed where it is missing, star the best one, finish.
 * The message for a manager and the longer draft come after that, so nothing competes with finishing.
 */
export function WeekReview({ info }: { info: ReviewPeriod }) {
  const now = useClock();
  const entries = useEntries();
  const recaps = useRecaps();
  const [helper, setHelper] = useState<Entry | null>(null);
  const [picked, setPicked] = useState<string | undefined>();
  const [message, setMessage] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  if (!now) return <PageSkeleton />;

  const today = new Date(now);
  const week = inWeek(entries, startOfWeek(today));
  const top = week.find((e) => e.id === picked)?.id;
  const rec = recaps[weekKey(today)];
  const run = streak(recaps, today);

  function finish() {
    recapStore.done(top);
    setMessage(false);
    setCelebrate(true);
    setTimeout(() => setCelebrate(false), 1500);
    const next = streak({ ...recaps, [weekKey(today)]: { doneAt: new Date().toISOString() } }, today);
    track("recap_done", { wins: week.length, streak: next });
    if (next >= 2) cheer.streak(next);
    else cheer.recapDone();
    window.scrollTo({ top: 0 });
  }

  function skip() {
    recapStore.skip();
    track("recap_skipped");
    toast("Week skipped. Your streak is safe. See you next week.");
  }

  if (rec?.doneAt)
    return (
      <motion.div key="done" variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
        <div className="relative flex items-center gap-3">
          {celebrate && <span aria-hidden className="pointer-events-none absolute left-6 top-6 size-0"><Confetti seed={week.length + 3} /></span>}
          <span aria-hidden className="flex size-12 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-strong">{run > 1 ? <Flame className="size-6" strokeWidth={1.75} /> : <Check className="size-6" strokeWidth={2} />}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[20px] font-bold leading-tight text-ink">Week finished</h2>
            {run > 1 && <p className="text-[15px] text-ink-600">{run} weeks in a row.</p>}
          </div>
          <button type="button" onClick={() => { setPicked(rec.topId); recapStore.reopen(); }} className="min-h-11 rounded-full px-3 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">Change it</button>
        </div>
        {week.length > 0 && <MessageCard entries={entries} today={today} topId={rec.topId} />}
        <ReviewDraft info={info} folded />
      </motion.div>
    );

  if (message)
    return (
      <motion.div key="message" variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-3">
        <button type="button" onClick={() => setMessage(false)} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">
          <ArrowLeft className="size-4" strokeWidth={2} aria-hidden /> Back to my week
        </button>
        <MessageCard entries={entries} today={today} topId={top} />
      </motion.div>
    );

  return (
    <motion.div key="week" variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
      {week.length ? (
        <>
          <p className="text-[15px] text-ink-600">Your week, {info.title}. Tap the star on your best win.</p>
          <ul className="flex flex-col gap-2">
            {week.map((e) => <WeekWin key={e.id} entry={e} best={e.id === top} onStar={() => setPicked(e.id === top ? undefined : e.id)} onFix={() => setHelper(e)} />)}
          </ul>
          <Button type="button" onClick={finish} className="w-full tablet:w-fit tablet:min-w-56"><Check className="size-5" strokeWidth={2} aria-hidden /> Finish week</Button>
        </>
      ) : (
        <Card className="flex flex-col items-start gap-3">
          <p className="text-[17px] font-bold">Nothing saved this week yet.</p>
          <p className="text-[15px] text-ink-600">What did you get done? Small things count.</p>
          <Button type="button" onClick={() => openWinForm()}>Add a win</Button>
        </Card>
      )}
      <div className="-mt-1 flex flex-col gap-2 tablet:flex-row tablet:items-center">
        {entries.length > 0 && (
          <Button type="button" variant="secondary" onClick={() => { setMessage(true); window.scrollTo({ top: 0 }); }}><ClipboardCopy className="size-5" strokeWidth={1.75} aria-hidden /> Copy a message for your manager</Button>
        )}
        {run > 0 && canSkip(recaps, today) && (
          <button type="button" onClick={skip} className="min-h-11 rounded-full px-3 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">Busy week? Skip it and keep your streak</button>
        )}
      </div>
      <AnimatePresence>{helper && <ResultHelper key="rh" queue={[helper]} onClose={() => setHelper(null)} />}</AnimatePresence>
    </motion.div>
  );
}

function WeekWin({ entry, best, onStar, onFix }: { entry: Entry; best: boolean; onStar: () => void; onFix: () => void }) {
  return (
    <li className={clsx("flex items-start gap-1 rounded-[20px] py-2 pl-4 pr-1.5 transition-colors", best ? "bg-accent-tint" : "bg-surface")}>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 py-1.5">
        <p dir="auto" className="text-[17px] font-semibold leading-snug text-ink">{becauseSentence(entry)}</p>
        <time dateTime={workDate(entry).toISOString()} title={workStamp(entry)} className="text-[13px] text-ink-600">{workDate(entry).toLocaleDateString("en", { weekday: "long" })}</time>
        {!entry.result && <Button type="button" variant="secondary" className="mt-1 h-11 px-4 text-[15px] text-accent-strong!" aria-label={`What changed? ${entry.did}`} onClick={onFix}>What changed?</Button>}
      </div>
      <motion.button type="button" aria-pressed={best} aria-label={`Best win: ${entry.did}`} title="Best win" whileTap={{ scale: 0.8 }} transition={spring} onClick={onStar} className="flex size-11 flex-none items-center justify-center rounded-full text-accent-strong transition-colors hover:bg-accent-soft">
        <Star className="size-6" fill={best ? "currentColor" : "none"} strokeWidth={1.75} aria-hidden />
      </motion.button>
    </li>
  );
}
