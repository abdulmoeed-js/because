"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleDashed, Quote, Repeat, Share2, ShieldCheck, Signpost, type LucideIcon } from "lucide-react";
import clsx from "clsx";
import { EntryRow } from "@/components/log/entry-row";
import { IconRing } from "@/components/ui/card";
import { backedUp, needsProof, proofBoard, type ProofGroup } from "@/lib/insights";
import { fadeUp, listStagger, spring } from "@/lib/motion";
import { proofTypeHint, proofTypeLabel, type Entry, type ProofType } from "@/lib/types";

const icons: Record<ProofGroup["type"], LucideIcon> = { how_often: Repeat, prevented: ShieldCheck, decision: Signpost, their_words: Quote, reached: Share2, none: CircleDashed };

/**
 * The Proof board: one block per kind of proof, showing the best backed-up win first and the rest on tap.
 * A win with nothing behind it asks for a link or quote right there. Kinds with no wins are named at the end.
 */
export function ProofBoard({ entries, filtered, onFixResult }: { entries: Entry[]; filtered: boolean; onFixResult: (e: Entry) => void }) {
  const { groups, missing } = proofBoard(entries);
  const open = groups.reduce((n, g) => n + g.open, 0);
  const strongest = groups.find((g) => g.type !== "none" && g.wins.some(backedUp));
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] text-ink-600">
        {strongest && <>Your strongest proof is <b className="font-semibold text-ink">{proofTypeLabel[strongest.type as ProofType].toLowerCase()}</b>. </>}
        {open > 0 ? <><b className="font-semibold text-ink tabular">{open} {open === 1 ? "win" : "wins"}</b> could use a link or a quote.</> : strongest && "Every win here has proof."}
      </p>
      <motion.div variants={listStagger} initial="hidden" animate="show" className="grid items-start gap-x-4 gap-y-6 tablet:grid-cols-2">
        {groups.map((g) => <Group key={g.type} group={g} onFixResult={onFixResult} />)}
        {/* With a filter on, a kind can look empty when it isn't, so nothing is called missing. */}
        {!filtered && missing.length > 0 && (
          <motion.section variants={fadeUp} aria-label="Kinds with no wins yet" className="flex flex-col gap-3 rounded-[var(--radius-card)] border-[1.5px] border-dashed border-accent p-4">
            <h2 className="text-[15px] font-semibold text-ink">No wins here yet</h2>
            <ul className="flex flex-col gap-3">
              {missing.map((t) => {
                const Icon = icons[t];
                return (
                  <li key={t} className="flex items-start gap-2.5">
                    <Icon className="mt-0.5 size-4 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden />
                    <span className="flex flex-col">
                      <span className="text-[15px] font-semibold text-ink">{proofTypeLabel[t]}</span>
                      <span className="text-[15px] text-ink-600">{proofTypeHint[t]}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </motion.section>
        )}
      </motion.div>
    </div>
  );
}

function Group({ group: { type, wins, open }, onFixResult }: { group: ProofGroup; onFixResult: (e: Entry) => void }) {
  const [all, setAll] = useState(false);
  const Icon = icons[type];
  const label = type === "none" ? "No kind yet" : proofTypeLabel[type];
  const hint = type === "none" ? "Add proof or what changed, and it finds its place" : proofTypeHint[type];
  const rest = wins.length - 1;
  const restOpen = open - (needsProof(wins[0]) ? 1 : 0);
  return (
    <motion.section variants={fadeUp} aria-label={label} className="flex min-w-0 flex-col gap-2">
      <div className="group flex items-center gap-3">
        <IconRing><Icon className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
        <div className="flex min-w-0 flex-col">
          <h2 className="text-[17px] font-bold text-ink">{label}</h2>
          <p className="text-[15px] text-ink-600">{hint}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {(all ? wins : wins.slice(0, 1)).map((e, i) => <EntryRow key={e.id} index={i} entry={e} showDay askProof onFixResult={onFixResult} />)}
        </AnimatePresence>
      </ul>
      {rest > 0 && (
        <motion.button type="button" layout transition={spring} aria-expanded={all} onClick={() => setAll((v) => !v)} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-1 text-[15px] font-semibold text-accent-strong">
          {all ? "Show less" : `${rest} more${restOpen > 0 ? `, ${restOpen} without proof` : ""}`}
          <ChevronDown className={clsx("size-4 transition-transform", all && "rotate-180")} strokeWidth={2} aria-hidden />
        </motion.button>
      )}
    </motion.section>
  );
}
