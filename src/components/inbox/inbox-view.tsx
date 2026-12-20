"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PartyPopper, Sparkles } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { PageHeader } from "@/components/shell/page-header";
import { EntryRow } from "@/components/log/entry-row";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Confetti } from "@/components/motion/confetti";
import { dismiss, reasonLabel, undismiss, useInbox, type Reason } from "@/lib/inbox";
import { useClock } from "@/lib/use-clock";
import { track } from "@/lib/analytics";
import type { Entry } from "@/lib/types";
import { fadeUp, pop, spring } from "@/lib/motion";

const order: Reason[] = ["result", "stronger", "proof"];
const tone: Record<Reason, string> = {
  result: "bg-warning-soft text-warning-ink",
  stronger: "bg-accent text-accent-ink",
  proof: "bg-accent-soft text-accent-strong",
};

/** Priority inbox: the wins that need one more step, most important first. */
export function InboxView() {
  const now = useClock();
  const { groups, total } = useInbox(now);
  const [helper, setHelper] = useState<Entry[] | null>(null);
  const [only, setOnly] = useState<Reason | null>(null);

  if (!now) return <PageSkeleton />;

  function done(e: Entry, r: Reason) {
    dismiss(e.id, r);
    track("inbox_action", { reason: r, action: "done" });
    toast("Marked done.", { action: { label: "Undo", onClick: () => undismiss(e.id, r) }, duration: 5000 });
  }

  const shown = order.filter((r) => groups[r].length && (!only || only === r));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Inbox"
        tabs="record"
        summary="Wins that need one more step before they count as proof."
        actions={
          <motion.span variants={pop} initial="hidden" animate="show" className="rounded-full bg-accent px-3.5 py-2 text-[13px] font-semibold text-accent-ink tabular">
            <AnimatedNumber value={total} /> to do
          </motion.span>
        }
      />

      {total > 0 && (
        <div role="group" aria-label="Show" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] tablet:mx-0 tablet:px-0">
          <FilterPill active={!only} onClick={() => setOnly(null)} label="All" n={total} />
          {order.map((r) => groups[r].length > 0 && <FilterPill key={r} active={only === r} onClick={() => setOnly(only === r ? null : r)} label={reasonLabel[r].title} n={groups[r].length} />)}
        </div>
      )}

      <AnimatePresence mode="popLayout" initial={false}>
        {total === 0 ? (
          <motion.div key="zero" variants={fadeUp} initial="hidden" animate="show" className="relative flex flex-col items-center gap-2 overflow-visible rounded-[var(--radius-card)] bg-accent-soft px-6 py-10 text-center">
            <span className="relative"><Confetti seed={7} /></span>
            <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 14 }} className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-ink">
              <PartyPopper className="size-7" strokeWidth={1.75} aria-hidden />
            </motion.span>
            <p className="text-[19px] font-bold text-accent-ink">Inbox zero.</p>
            <p className="max-w-sm text-[15px] text-ink-600">Every win has a result and proof. That&apos;s a record you can take into any review.</p>
            <Link href="/" className="mt-2 inline-flex min-h-10 items-center rounded-full bg-page px-4 text-[14px] font-semibold text-accent-strong transition-colors hover:bg-white">Log something new</Link>
          </motion.div>
        ) : (
          shown.map((r) => (
            <motion.section key={r} layout variants={fadeUp} initial="hidden" animate="show" exit="exit" transition={spring} aria-labelledby={`inbox-${r}`} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id={`inbox-${r}`} className="flex items-center gap-2 text-[17px] font-bold text-ink">
                    <span className={clsx("rounded-full px-2.5 py-0.5 text-[13px] font-semibold tabular", tone[r])}>{groups[r].length}</span>
                    {reasonLabel[r].title}
                  </h2>
                  <p className="text-[14px] text-ink-600">{reasonLabel[r].hint}</p>
                </div>
                {r !== "proof" && groups[r].length > 1 && (
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => { track("inbox_action", { reason: r, action: "fix" }); setHelper(groups[r]); }}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-accent px-3.5 text-[14px] font-semibold text-accent-ink"
                  >
                    <Sparkles className="size-4" strokeWidth={2} aria-hidden /> Fix all {groups[r].length}
                  </motion.button>
                )}
              </div>
              <ul className="flex flex-col">
                <AnimatePresence>
                  {groups[r].map((e, i) => (
                    <motion.li key={e.id} layout exit={{ opacity: 0, x: 40, height: 0 }} transition={spring} className="flex list-none items-start gap-1">
                      <div className="min-w-0 flex-1">
                        <EntryRow as="div" index={i} entry={e} onFixResult={(x) => setHelper([x])} />
                      </div>
                      <DoneButton label={e.did} onDone={() => done(e, r)} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </motion.section>
          ))
        )}
      </AnimatePresence>

      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </div>
  );
}

function FilterPill({ active, onClick, label, n }: { active: boolean; onClick: () => void; label: string; n: number }) {
  return (
    <motion.button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.95 }}
      className={clsx("inline-flex min-h-10 flex-none items-center gap-2 rounded-full px-3.5 text-[14px] font-semibold transition-colors", active ? "bg-accent-strong text-white" : "bg-chip text-ink hover:bg-accent-soft")}
    >
      {label}
      <span className={clsx("rounded-full px-1.5 text-[12px] tabular", active ? "bg-white/20" : "bg-page")}>{n}</span>
    </motion.button>
  );
}

/** Tick that fills and draws its check before the row slides away. */
function DoneButton({ label, onDone }: { label: string; onDone: () => void }) {
  const [ticked, setTicked] = useState(false);
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.9 }}
      onClick={() => {
        if (ticked) return;
        setTicked(true);
        window.setTimeout(onDone, 260);
      }}
      aria-label={`Mark done: ${label}`}
      title="Done, hide it from the inbox"
      className={clsx(
        "group/done mt-2 flex size-10 flex-none items-center justify-center rounded-full transition-colors",
        ticked ? "bg-accent-strong text-white" : "text-ink-600 ring-[1.5px] ring-inset ring-ink-400/40 hover:bg-accent-soft hover:text-accent-strong hover:ring-accent",
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {ticked ? (
          <motion.path key="draw" d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: "easeOut" }} />
        ) : (
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        )}
      </svg>
    </motion.button>
  );
}
