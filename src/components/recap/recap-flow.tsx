"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Confetti } from "@/components/motion/confetti";
import { track } from "@/lib/analytics";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ClipboardCopy, Flame, Send, Star, Wand2 } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Burst, ResultHelper } from "@/components/result-helper/result-helper";
import { PageHeader } from "@/components/shell/page-header";
import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";
import { ReviewLink } from "@/components/recap/month-recap";
import { QuickProof } from "@/components/proof/quick-proof";
import { UpdateComposer } from "@/components/update/update-composer";
import { defaultPicks, draftText, useUpdatePrefs } from "@/lib/weekly-update";
import { entryStore, startOfWeek, useEntries } from "@/lib/entry-store";
import { countSince, useCounters } from "@/lib/counter-store";
import { DAYS, canSkip, recapStore, streak, useRecaps, useReminder, weekKey, weekRange } from "@/lib/recap-store";
import { becauseSentence } from "@/lib/polish";
import { useRole } from "@/lib/role-packs";
import { useClock } from "@/lib/use-clock";
import { cheer } from "@/lib/cheer";
import { backedUp } from "@/lib/insights";
import { fadeUp, pop, spring } from "@/lib/motion";
import { inWeek, workDate, workStamp, workTime } from "@/lib/work-time";
import type { Entry } from "@/lib/types";

const STEPS = ["Your week", "Add what changed", "Your top win"];

export function RecapFlow({ picker }: { picker: React.ReactNode }) {
  const now = useClock();
  const entries = useEntries();
  const counters = useCounters();
  const recaps = useRecaps();
  const role = useRole();
  const [step, setStep] = useState(0);
  const [helper, setHelper] = useState<Entry[] | null>(null);
  const [top, setTop] = useState<string | undefined>();
  const [celebrate, setCelebrate] = useState(false);
  const [composing, setComposing] = useState(false);
  const prefs = useUpdatePrefs();

  if (!now) return <PageSkeleton />;

  const today = new Date(now);
  const since = startOfWeek(today).toISOString();
  const week = inWeek(entries, startOfWeek(today));
  const missing = week.filter((e) => !e.result);
  const withProof = week.filter((e) => e.proofs?.length || e.context).length;
  const ticks = counters.map((c) => ({ label: c.label, n: countSince(c, since) })).filter((c) => c.n > 0);
  const rec = recaps[weekKey(today)];
  const run = streak(recaps, today);

  function finish() {
    recapStore.done(top);
    setCelebrate(true);
    setTimeout(() => setCelebrate(false), 1000);
    const next = streak({ ...recaps, [weekKey(today)]: { doneAt: new Date().toISOString() } }, today);
    track("recap_done", { wins: week.length, streak: next });
    if (next >= 2) cheer.streak(next);
    else cheer.recapDone();
  }

  function skip() {
    recapStore.skip();
    track("recap_skipped");
    toast("Week skipped. Your streak is safe. See you next week.");
  }

  const counts = ticks.map((t) => `${t.n} ${t.label.toLowerCase()}`);
  const picks = defaultPicks(week, rec?.topId ?? top);
  const updateText = draftText({ ...prefs, wins: week.filter((e) => picks.includes(e.id)).sort((a, b) => picks.indexOf(a.id) - picks.indexOf(b.id)), counts, next: "", blockers: "", range: weekRange(today) });

  function copyUpdate() {
    track("update_copied", { format: prefs.format, wins: picks.length, via: "recap" });
    navigator.clipboard?.writeText(updateText).then(cheer.copied, () => toast("Couldn't copy. Try again?"));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Friday recap"
        tabs="record"
        summary={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{weekRange(today)}</span>
            <span aria-hidden>·</span>
            {run ? (
              <span className="inline-flex items-center gap-1 font-semibold text-accent-strong"><Flame className="size-4" strokeWidth={2} aria-hidden /><span><AnimatedNumber value={run} />-week streak</span></span>
            ) : (
              <span>Finish this recap to start a streak.</span>
            )}
          </span>
        }
      />
      {picker}

      <div className="flex flex-col gap-4">
        <div className="relative flex min-w-0 flex-col gap-4">
          <AnimatePresence mode="wait" initial={false}>
            {rec?.doneAt ? (
              <motion.div key="done" variants={fadeUp} initial="hidden" animate="show" exit="exit" transition={spring}>
                <Card className="relative flex flex-col gap-4 overflow-hidden bg-accent! text-accent-ink">
                  <motion.div aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-accent-soft/50" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
                  <span aria-hidden className="pointer-events-none absolute left-1/2 top-10 size-0"><Confetti seed={week.length + 3} /></span>
                  <p className="relative flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.04em]"><Check className="size-4" strokeWidth={2.5} aria-hidden /> Recap done</p>
                  <p className="relative text-[22px] font-bold leading-tight">
                    <AnimatedNumber value={week.length} /> {week.length === 1 ? "win" : "wins"} on your record this week.
                  </p>
                  {week.length > 0 && (
                    <div className="relative flex flex-col gap-2 rounded-[18px] bg-page/90 p-4 text-ink">
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-accent-strong"><Send className="size-3.5" strokeWidth={2} aria-hidden /> Your weekly update is ready</p>
                      <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-sans text-[15px] leading-relaxed" aria-label="Weekly update draft">{updateText}</pre>
                    </div>
                  )}
                  <div className="relative flex flex-wrap gap-2">
                    <Button type="button" variant="dark" onClick={copyUpdate} disabled={!week.length}>
                      <ClipboardCopy className="size-4" strokeWidth={1.75} aria-hidden /> Copy update
                    </Button>
                    <Button type="button" variant="secondary" className="bg-page/80!" onClick={() => setComposing(true)} disabled={!week.length}>
                      <Send className="size-4" strokeWidth={1.75} aria-hidden /> Edit and send
                    </Button>
                    <Button type="button" variant="ghost" className="text-accent-ink hover:bg-accent-soft/60" onClick={() => { recapStore.reopen(); setStep(0); }}>
                      Redo recap
                    </Button>
                  </div>
                </Card>
                {week.length > 0 && <div className="mt-4"><ReviewLink /></div>}
              </motion.div>
            ) : (
              <motion.div key="flow" variants={fadeUp} initial="hidden" animate="show" exit="exit" transition={spring} className="flex flex-col gap-4">
                <ol className="flex gap-2" aria-label="Recap steps">
                  {STEPS.map((s, i) => (
                    <li key={s} className="flex-1">
                      <button type="button" onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className="flex w-full flex-col gap-1.5 text-left">
                        <span className="h-1.5 overflow-hidden rounded-full bg-accent-soft">
                          <motion.span className="block h-full rounded-full bg-accent-strong" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={spring} />
                        </span>
                        <span className={clsx("text-[13px] font-semibold", i === step ? "text-accent-strong" : "text-ink-600")}>{s}</span>
                      </button>
                    </li>
                  ))}
                </ol>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={spring}>
                    <Card className="flex flex-col gap-4 bg-page! shadow-[0_1px_2px_rgba(14,15,12,0.04),0_12px_32px_rgba(75,42,156,0.10)]">
                      {step === 0 && (week.length ? <WeekSummary week={week} withProof={withProof} ticks={ticks} /> : <QuickWins starters={role.did} />)}
                      {step === 1 && <GapsStep missing={missing} total={week.length} onFix={() => setHelper(missing)} />}
                      {step === 2 && <TopStep week={week} top={top} onPick={setTop} />}
                    </Card>
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-2">
                  {step > 0 && <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
                  <span className="flex-1" />
                  {step < 2 ? (
                    <Button type="button" onClick={() => setStep(step + 1)} disabled={step === 0 && !week.length}>
                      {step === 1 && missing.length ? "Skip for now" : "Next"}
                    </Button>
                  ) : (
                    <Button type="button" onClick={finish} disabled={!week.length}>Finish recap</Button>
                  )}
                </div>
                {canSkip(recaps, today) && (
                  <button type="button" onClick={skip} className="self-center text-[13px] font-medium text-ink-600 underline-offset-4 hover:text-accent-strong hover:underline">
                    Busy week? Skip it and keep your streak
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>{celebrate && <Burst />}</AnimatePresence>
        </div>

        <ReminderLink />
      </div>
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
      <AnimatePresence>
        {composing && <UpdateComposer key="wu" week={week} counts={counts} range={weekRange(today)} topId={rec?.topId} onClose={() => setComposing(false)} />}
      </AnimatePresence>
    </div>
  );
}

function WeekSummary({ week, withProof, ticks }: { week: Entry[]; withProof: number; ticks: { label: string; n: number }[] }) {
  const stats = [
    { n: week.length, label: week.length === 1 ? "win logged" : "wins logged" },
    { n: week.filter((e) => e.result).length, label: "with a result" },
    { n: withProof, label: "with proof" },
  ];
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 0.05 * i }} className="rounded-[18px] bg-accent-soft p-3">
            <p className="text-[28px] font-bold leading-none text-accent-ink tabular">{s.n}</p>
            <p className="mt-1 text-[13px] font-medium text-accent-strong">{s.label}</p>
          </motion.div>
        ))}
      </div>
      {ticks.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {ticks.map((t) => (
            <span key={t.label} className="rounded-full bg-chip px-3 py-1.5 text-[13px] text-ink tabular"><b>{t.n}</b> {t.label.toLowerCase()}</span>
          ))}
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {week.map((e) => (
          <li key={e.id} className="flex gap-2.5 text-[15px] leading-snug text-ink">
            <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", e.result ? "bg-accent-strong" : "bg-warning-ink/60")} aria-hidden />
            <span className="min-w-0">
              {becauseSentence(e)}
              <time dateTime={workDate(e).toISOString()} title={workStamp(e)} className="mt-0.5 block text-[13px] text-ink-600 tabular">
                {workDate(e).toLocaleDateString("en", { weekday: "short" })}, {workTime(e)}
              </time>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Empty week: three one-line wins, tap a starter or type. */
function QuickWins({ starters }: { starters: string[] }) {
  const [lines, setLines] = useState(["", "", ""]);
  const filled = lines.filter((l) => l.trim());
  function save() {
    filled.forEach((did) => entryStore.add({ did, result: "", proofHints: [] }));
    filled.forEach(() => track("entry_saved", { has_result: false, has_proof: false, source: "quick_wins" }));
    cheer.saved(false);
    setLines(["", "", ""]);
  }
  return (
    <>
      <div>
        <p className="text-[19px] font-bold text-ink">3 quick wins</p>
        <p className="mt-1 text-[14px] text-ink-600">Nothing logged yet this week. What did you get done? Small things count.</p>
      </div>
      {lines.map((v, i) => (
        <label key={i} className="flex items-center gap-3 rounded-[16px] bg-surface px-4 py-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-accent-ink">{i + 1}</span>
          <input
            dir="auto"
            aria-label={`Win ${i + 1}`}
            value={v}
            placeholder={`${starters[i] ?? "Finished "}…`}
            onChange={(e) => setLines(lines.map((l, j) => (j === i ? e.target.value : l)))}
            className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-400 focus:outline-none"
          />
        </label>
      ))}
      <Button type="button" onClick={save} disabled={!filled.length}>
        Add {filled.length || ""} {filled.length === 1 ? "win" : "wins"} to my record
      </Button>
    </>
  );
}

function GapsStep({ missing, total, onFix }: { missing: Entry[]; total: number; onFix: () => void }) {
  if (!missing.length)
    return (
      <motion.div variants={pop} initial="hidden" animate="show" className="flex flex-col items-center gap-2 py-4 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-ink"><Check className="size-6" strokeWidth={2.5} aria-hidden /></span>
        <p className="text-[17px] font-semibold text-ink">{total ? "Every win has a result." : "Nothing to fill in."}</p>
        <p className="text-[14px] text-ink-600">That&apos;s what makes it proof.</p>
      </motion.div>
    );
  return (
    <>
      <div>
        <p className="text-[19px] font-bold text-ink">{missing.length} {missing.length === 1 ? "win needs" : "wins need"} a result</p>
        <p className="mt-1 text-[14px] text-ink-600">Three taps each: who it helped, what changed, how much.</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {missing.slice(0, 4).map((e) => (
          <li key={e.id} className="truncate rounded-[14px] bg-warning-soft px-3 py-2 text-[14px] font-medium text-warning-ink">{e.did}</li>
        ))}
        {missing.length > 4 && <li className="px-3 text-[13px] text-ink-600">and {missing.length - 4} more</li>}
      </ul>
      <Button type="button" onClick={onFix}>
        <Wand2 className="size-4" strokeWidth={1.75} aria-hidden /> Fix {missing.length === 1 ? "it" : `all ${missing.length}`} now
      </Button>
    </>
  );
}

function TopStep({ week, top, onPick }: { week: Entry[]; top?: string; onPick: (id: string) => void }) {
  // Offer a link or quote only for the picked win, and only while it has no proof.
  const bare = week.find((e) => e.id === top && !e.confidential && !backedUp(e));
  return (
    <>
      <div>
        <p className="text-[19px] font-bold text-ink">Your top win</p>
        <p className="mt-1 text-[14px] text-ink-600">The one you&apos;d mention in your next one-to-one.</p>
      </div>
      <div role="radiogroup" aria-label="Top win" className="flex flex-col gap-2">
        {week.map((e) => {
          const on = e.id === top;
          return (
            <motion.button
              key={e.id}
              type="button"
              role="radio"
              aria-checked={on}
              whileTap={{ scale: 0.98 }}
              onClick={() => onPick(e.id)}
              className={clsx("flex items-start gap-3 rounded-[16px] border-[1.5px] p-3 text-left text-[15px] leading-snug transition-colors", on ? "border-accent-strong bg-accent-soft text-accent-ink" : "border-line bg-page text-ink hover:border-accent")}
            >
              <Star className={clsx("mt-0.5 size-4 shrink-0", on ? "text-accent-strong" : "text-ink-400")} fill={on ? "currentColor" : "none"} strokeWidth={1.75} aria-hidden />
              {becauseSentence(e)}
            </motion.button>
          );
        })}
      </div>
      {bare && (
        <div className="flex flex-col gap-2">
          <p className="text-[14px] text-ink-600">Did someone thank you for it, or is there a link that shows it?</p>
          <QuickProof key={bare.id} entry={bare} via="recap" />
        </div>
      )}
    </>
  );
}

/** Reminder settings live on You; this row shows the current one and links there. */
function ReminderLink() {
  const r = useReminder();
  const day = DAYS.find((d) => d.day === r.day)?.label ?? "Fri";
  const [h, m] = r.time.split(":").map(Number);
  const time = new Date(2000, 0, 1, h || 0, m || 0).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
  const how = [r.email && "email", r.push && "push"].filter(Boolean).join(" and ") || "in the app only";
  return (
    <Link href="/settings#reminders" className="group flex items-center gap-3 rounded-[20px] bg-surface p-4 transition-colors hover:bg-accent-soft/60">
      <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-strong transition-transform group-hover:rotate-12"><Bell className="size-5" strokeWidth={1.75} aria-hidden /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold text-ink">Reminder: {day} at {time}</span>
        <span className="text-[13px] text-ink-600">By {how}. Change it in You.</span>
      </span>
      <ChevronRight className="size-5 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
