"use client";

import { AnimatedNumber } from "@/components/motion/animated-number";
import { track } from "@/lib/analytics";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Hash, Minus, Plus, X } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import { MAX_COUNTERS, counterStore, countSince, milestone, roleCounters, startOfQuarter, useCounters, type Counter } from "@/lib/counter-store";
import { startOfWeek } from "@/lib/entry-store";
import { useRole } from "@/lib/role-packs";
import { pop, spring } from "@/lib/motion";

/** One-tap counters for repeat work, with week and quarter totals. */
export function Counters() {
  const counters = useCounters();
  const role = useRole();
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState("");

  // Dates are read only on the client, once counters exist.
  const week = counters.length ? startOfWeek().toISOString() : "";
  const quarter = counters.length ? startOfQuarter().toISOString() : "";
  const suggestions = roleCounters[role.id].filter((s) => !counters.some((c) => c.label.toLowerCase() === s.toLowerCase()));
  const full = counters.length >= MAX_COUNTERS;

  function add(label: string) {
    const c = counterStore.add(label);
    if (c) {
      toast(`Counting ${c.label.toLowerCase()}. One tap each time.`);
      setAdding(true); // keep the picker open so several can be added in a row
    }
    else if (full) toast(`You can keep up to ${MAX_COUNTERS} counters.`);
    setCustom("");
  }

  return (
    <section aria-labelledby="counters" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="counters" className="flex items-center gap-2 text-[15px] font-semibold">
          <span className="size-2 rounded-full bg-accent-strong" aria-hidden />
          Counters
        </h2>
        {counters.length > 0 && !full && (
          <button type="button" onClick={() => setAdding((v) => !v)} aria-expanded={adding} className="text-[13px] font-semibold text-accent-strong">
            {adding ? "Done" : "+ Add counter"}
          </button>
        )}
      </div>

      {counters.length === 0 && <p className="text-[15px] text-ink-600">Count the things you do again and again. Small numbers add up to proof.</p>}

      {counters.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 tablet:grid-cols-3 desktop:grid-cols-4">
          <AnimatePresence initial={false}>
            {counters.map((c) => (
              <CounterTile key={c.id} counter={c} week={week} quarter={quarter} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      <AnimatePresence initial={false}>
        {(counters.length === 0 || adding) && !full && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
            <div className="flex flex-col gap-2 rounded-[var(--radius-action)] bg-accent-soft/60 p-3">
              {suggestions.length > 0 && (
                <>
                  <span className="text-[13px] font-medium text-accent-ink">{role.id === "general" ? "Ideas for your work" : `Ideas for ${role.label.toLowerCase()} work`}</span>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested counters">
                    {suggestions.map((s) => (
                      <Chip key={s} className="bg-page!" onClick={() => add(s)}>
                        + {s}
                      </Chip>
                    ))}
                  </div>
                </>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  add(custom);
                }}
                className="flex gap-2"
              >
                <input
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  maxLength={32}
                  placeholder="Or name your own, like Invoices sent"
                  aria-label="New counter name"
                  className="min-w-0 flex-1 rounded-full bg-page px-4 py-2.5 text-[15px] placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <button type="submit" disabled={!custom.trim()} className="rounded-full bg-accent px-4 text-[15px] font-semibold text-accent-ink disabled:opacity-50">
                  Add
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function CounterTile({ counter, week, quarter }: { counter: Counter; week: string; quarter: string }) {
  const thisWeek = countSince(counter, week);
  const thisQuarter = countSince(counter, quarter);
  const [bursts, setBursts] = useState<number[]>([]);

  function plus() {
    counterStore.tick(counter.id);
    track("counter_tick");
    const id = Date.now();
    setBursts((b) => [...b, id]);
    setTimeout(() => setBursts((b) => b.filter((x) => x !== id)), 700);
    const m = milestone(thisWeek + 1, counter.label);
    if (m) toast(m);
  }

  function remove() {
    const removed = counterStore.remove(counter.id);
    if (removed) toast(`${counter.label} removed.`, { action: { label: "Undo", onClick: () => counterStore.restore(removed) }, duration: 6000 });
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={spring}
      whileHover={{ y: -3 }}
      className="relative flex list-none flex-col gap-2 rounded-[var(--radius-action)] bg-page p-3 shadow-[0_1px_2px_rgba(14,15,12,0.04),0_8px_24px_rgba(75,42,156,0.08)] transition-shadow duration-300 hover:shadow-[0_2px_4px_rgba(14,15,12,0.05),0_14px_32px_rgba(75,42,156,0.16)]"
    >
      <div className="flex items-start gap-1.5 pr-6">
        <Hash className="mt-0.5 size-3.5 flex-none text-accent-strong" strokeWidth={2} aria-hidden />
        <span className="line-clamp-2 text-[13px] font-semibold leading-tight">{counter.label}</span>
      </div>
      <button type="button" onClick={remove} aria-label={`Remove ${counter.label}`} className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full text-ink-400 hover:bg-chip hover:text-ink">
        <X className="size-3.5" strokeWidth={2} aria-hidden />
      </button>
      <div className="flex items-center justify-between gap-2">
        <span className="relative flex h-9 items-baseline gap-1.5">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={thisWeek} variants={pop} initial="hidden" animate="show" exit={{ opacity: 0, y: -10 }} className="block font-display text-[32px] font-black leading-9 text-accent-ink tabular" aria-live="polite">
              {thisWeek}
            </motion.span>
          </AnimatePresence>
          <span className="whitespace-nowrap text-[13px] text-ink-600">this week</span>
        </span>
        <div className="flex flex-none items-center gap-1">
          <motion.button
            type="button"
            whileHover={{ scale: 1.08, rotate: 90 }}
            whileTap={{ scale: 0.85 }}
            onClick={plus}
            aria-label={`Add one to ${counter.label}`}
            className="relative flex size-11 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_6px_16px_rgba(75,42,156,0.25)]"
          >
            <Plus className="size-5" strokeWidth={2.25} aria-hidden />
            <AnimatePresence>
              {bursts.map((id) => (
                <motion.span
                  key={id}
                  className="pointer-events-none absolute -top-2 text-[15px] font-bold text-accent-strong"
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: -26 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                  aria-hidden
                >
                  +1
                </motion.span>
              ))}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
      <div className="flex h-7 items-center justify-between gap-2">
        <span className="text-[13px] text-ink-600 tabular"><AnimatedNumber value={thisQuarter} /> this quarter</span>
        {thisWeek > 0 && (
          <button type="button" onClick={() => counterStore.untick(counter.id)} aria-label={`Take one off ${counter.label}`} className="flex size-7 items-center justify-center rounded-full text-ink-600 hover:bg-chip">
            <Minus className="size-3.5" strokeWidth={2} aria-hidden />
          </button>
        )}
      </div>
    </motion.li>
  );
}
