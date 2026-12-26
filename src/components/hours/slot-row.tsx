"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Coffee, Moon, Plus } from "lucide-react";
import clsx from "clsx";
import { EntryRow } from "@/components/log/entry-row";
import { kindLabel, toHHMM, type Slot } from "@/lib/shift-store";
import { hourLabel } from "@/lib/hours-store";
import { openWinForm } from "@/lib/win-form";
import type { Entry } from "@/lib/types";
import { fadeUp, spring } from "@/lib/motion";

type State = "past" | "now" | "future";

const grid = "grid list-none grid-cols-[52px_minmax(0,1fr)] gap-3 tablet:grid-cols-[64px_minmax(0,1fr)]";

/** One hour. Empty: a slim line that opens the add form for that hour. With wins: a card per win; the hour itself is the way to add more. */
export function SlotRow({ date, slot, entries, state, onFixResult, dense = false }: { date: string; slot: Slot; entries: Entry[]; state: State; onFixResult: (e: Entry) => void; dense?: boolean }) {
  const logged = entries.length > 0;
  const hour = hourLabel(slot.index);
  const isNow = state === "now";
  const status = slot.kind === "break" ? "Break" : slot.quiet ? "Nothing to note" : slot.kind ? kindLabel[slot.kind] : "";
  const add = () => openWinForm({ date, start: toHHMM(slot.start), mins: slot.mins });
  const time = "text-right text-[13px] font-semibold leading-[18px] tabular";

  return (
    <motion.li id={`hour-${slot.index}`} variants={fadeUp} initial="hidden" animate="show" transition={spring} className={clsx(grid, "scroll-mt-24")}>
      {logged ? (
        <button type="button" onClick={add} title="Add a win at this hour" aria-label={`Add a win at ${hour}`} className={clsx(time, "-mr-1.5 h-10 self-start rounded-full pr-1.5 transition-colors hover:bg-accent-soft hover:text-accent-strong", !dense && "mt-1.5", isNow ? "text-accent-strong" : "text-ink")}>{hour}</button>
      ) : (
        <span className={clsx(time, "pt-[11px]", isNow ? "text-accent-strong" : "text-ink-600")}>{hour}</span>
      )}

      <div className="flex min-w-0 flex-col gap-1">
        {logged ? (
          <>
            <ul aria-label={`Wins at ${hour}`} className={clsx("flex min-w-0 flex-col", dense ? "gap-1" : "gap-2")}>
              <AnimatePresence initial={false}>
                {entries.map((e, i) => <EntryRow key={e.id} index={i} entry={e} onFixResult={onFixResult} dense={dense} />)}
              </AnimatePresence>
            </ul>
            {status && !dense && <p className="px-4 pb-1 text-[15px] text-ink-600">{status}</p>}
          </>
        ) : (
          <button
            type="button"
            onClick={add}
            aria-label={`${hour}. ${status || "Free"}. Add a win`}
            className="group flex h-10 w-full items-center gap-3 rounded-full pr-1 text-left transition-colors hover:bg-accent-soft"
          >
            {isNow ? (
              <span className="flex items-center gap-1.5 rounded-full bg-accent-strong px-2.5 py-1 text-[13px] font-semibold text-white">
                <span className="relative flex size-2" aria-hidden>
                  <span className="absolute inline-flex size-full rounded-full bg-accent opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex size-2 rounded-full bg-accent" />
                </span>
                Now
              </span>
            ) : null}
            {status && (
              <span className="flex items-center gap-1.5 text-[15px] text-ink-600">
                {slot.kind === "break" ? <Coffee className="size-4" strokeWidth={1.75} aria-hidden /> : slot.quiet ? <Moon className="size-4" strokeWidth={1.75} aria-hidden /> : null}
                {status}
              </span>
            )}
            <span aria-hidden className={clsx("h-px flex-1 transition-colors group-hover:bg-transparent", isNow ? "bg-accent-strong/50" : "bg-line")} />
            <span aria-hidden className="hidden text-[13px] font-semibold text-accent-strong group-hover:inline group-focus-visible:inline">Add a win</span>
            <span aria-hidden className={clsx("flex size-8 flex-none items-center justify-center rounded-full", isNow ? "bg-accent text-accent-ink" : "text-accent-strong/80")}>
              <Plus className="size-4" strokeWidth={2} />
            </span>
          </button>
        )}
      </div>
    </motion.li>
  );
}

/** Compact view: a run of free hours as one line. Tap to see them. */
export function GapRow({ from, to, onOpen }: { from: number; to: number; onOpen: () => void }) {
  const n = to - from;
  return (
    <li className={grid}>
      <span className="pt-[11px] text-right text-[13px] font-medium leading-[18px] text-ink-600 tabular">{hourLabel(from)}</span>
      <button type="button" aria-expanded={false} onClick={onOpen} aria-label={`${hourLabel(from)} to ${hourLabel(to)}, ${n} free ${n === 1 ? "hour" : "hours"}. Show`} className="group flex h-10 w-full items-center gap-3 rounded-full pr-2 text-left text-[13px] text-ink-600 transition-colors hover:bg-accent-soft">
        <span className="tabular">{n} free {n === 1 ? "hour" : "hours"}</span>
        <span aria-hidden className="h-px flex-1 bg-line group-hover:bg-transparent" />
        <ChevronDown className="size-4 text-accent-strong/80" strokeWidth={2} aria-hidden />
      </button>
    </li>
  );
}
