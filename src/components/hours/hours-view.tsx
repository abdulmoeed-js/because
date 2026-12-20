"use client";

import { ViewSwitch } from "@/components/shell/page-header";
import { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Clock, Lock, Pencil } from "lucide-react";
import clsx from "clsx";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { SlotRow } from "@/components/hours/slot-row";
import { useEntries } from "@/lib/entry-store";
import {
  SLOT_LENGTHS,
  buildSlots,
  dateKey,
  fmtDuration,
  fmtMin,
  fromHHMM,
  setShift,
  shiftLength,
  toHHMM,
  useDays,
  useShift,
  type Shift,
} from "@/lib/shift-store";
import type { Entry } from "@/lib/types";
import { pop, spring } from "@/lib/motion";

/** Ticks every 30 s on the client; 0 while prerendering, so no Date is read on the server. */
function useClock() {
  return useSyncExternalStore(
    (cb) => {
      const id = setInterval(cb, 30_000);
      return () => clearInterval(id);
    },
    () => Math.floor(Date.now() / 30_000) * 30_000,
    () => 0,
  );
}

export function HoursView() {
  const now = useClock();
  const shift = useShift();
  const days = useDays();
  const entries = useEntries();
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [editingShift, setEditingShift] = useState(false);

  if (!now) return <div className="h-[60vh]" aria-busy="true" />;

  const day = new Date(now);
  day.setDate(day.getDate() + offset);
  const date = dateKey(day);
  const overnight = shift.end <= shift.start;
  const slots = buildSlots(shift, days[date]);

  // Minute of the shift for an entry, so it lands in the right slot even after lengths change.
  const placed = new Map<number, Entry[]>();
  for (const e of entries) {
    let m: number | null = null;
    if (e.slot?.date === date) m = fromHHMM(e.slot.start);
    else if (!e.slot) {
      const at = new Date(e.loggedAt);
      if (dateKey(at) === date) m = at.getHours() * 60 + at.getMinutes();
    }
    if (m === null) continue;
    if (overnight && m < shift.start) m += 1440;
    const s = slots.find((x) => m! >= x.start && m! < x.start + x.mins);
    if (s) placed.set(s.index, [...(placed.get(s.index) ?? []), e]);
  }

  let nowMin = -1;
  if (offset === 0) {
    const n = new Date(now);
    nowMin = n.getHours() * 60 + n.getMinutes();
    if (overnight && nowMin < shift.start) nowMin += 1440;
  }

  const work = slots.filter((s) => s.kind !== "break");
  const done = work.filter((s) => s.quiet || placed.get(s.index)?.length).length;
  const pct = work.length ? Math.round((done / work.length) * 100) : 0;

  const dayLabel =
    offset === 0 ? "Today" : offset === -1 ? "Yesterday" : offset === 1 ? "Tomorrow" : day.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div className="flex w-full flex-col gap-5">
      <ViewSwitch tabs="today" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[32px] font-bold leading-[38px] tracking-[-0.015em]">Hours</h1>
        <div className="flex items-center gap-1 rounded-full bg-page p-1 shadow-[var(--shadow-float)]">
          <button type="button" aria-label="Previous day" onClick={() => { setOffset((o) => o - 1); setOpen(null); }} className="flex size-9 items-center justify-center rounded-full text-accent-strong hover:bg-accent-soft">
            <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={date} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring} className="min-w-[104px] text-center text-sm font-semibold tabular">
              {dayLabel}
            </motion.span>
          </AnimatePresence>
          <button type="button" aria-label="Next day" onClick={() => { setOffset((o) => o + 1); setOpen(null); }} className="flex size-9 items-center justify-center rounded-full text-accent-strong hover:bg-accent-soft">
            <ChevronRight className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </div>

      <Card className="flex flex-col gap-4 bg-accent! text-accent-ink">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-page/80 text-accent-strong">
            <Clock className="size-5" strokeWidth={1.75} aria-hidden />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[13px] font-medium opacity-80">Work hours</span>
            <span className="text-[17px] font-semibold tabular">
              {fmtMin(shift.start)} – {fmtMin(shift.end)} <span className="whitespace-nowrap">· {fmtDuration(shiftLength(shift))}</span>
            </span>
          </div>
          <Button variant="dark" aria-label={editingShift ? "Close shift editor" : "Edit shift"} className="h-10 px-3 text-sm tablet:px-4" onClick={() => setEditingShift((v) => !v)} aria-expanded={editingShift}>
            <Pencil className="size-4" strokeWidth={1.75} aria-hidden /> <span className="sr-only tablet:not-sr-only">{editingShift ? "Close" : "Edit shift"}</span>
          </Button>
        </div>
        <AnimatePresence initial={false}>
          {editingShift && <ShiftEditor shift={shift} onDone={() => setEditingShift(false)} />}
        </AnimatePresence>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[13px] font-medium">
            <span className="tabular">
              {done} of {work.length} slots logged
            </span>
            <motion.span key={pct} variants={pop} initial="hidden" animate="show" className="tabular">
              {pct}%
            </motion.span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-page/70" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Slots logged">
            <motion.div className="h-full rounded-full bg-accent-strong" initial={false} animate={{ width: `${pct}%` }} transition={spring} />
          </div>
        </div>
      </Card>

      <ol className="flex flex-col gap-2" aria-label={`Slots for ${dayLabel}`}>
        {slots.map((s) => (
          <SlotRow
            key={`${date}-${s.index}`}
            date={date}
            shift={shift}
            slot={s}
            entries={placed.get(s.index) ?? []}
            state={nowMin >= s.start + s.mins || offset < 0 ? "past" : nowMin >= s.start ? "now" : "future"}
            open={open === s.index}
            onToggle={() => setOpen((o) => (o === s.index ? null : s.index))}
            onLogged={(slotDone, keepOpen) => {
              const after = done + (slotDone ? 1 : 0);
              if (slotDone && after === work.length) toast("Shift complete. Every hour accounted for.");
              if (!keepOpen) setOpen(null);
            }}
          />
        ))}
      </ol>

      <p className="flex items-center justify-center gap-1.5 text-[13px] text-ink-600">
        <Lock className="size-3.5 text-accent-strong" strokeWidth={1.75} aria-hidden /> For your own record. This is not a timesheet, and no one else sees it.
      </p>
    </div>
  );
}

function ShiftEditor({ shift, onDone }: { shift: Shift; onDone: () => void }) {
  const [start, setStart] = useState(toHHMM(shift.start));
  const [end, setEnd] = useState(toHHMM(shift.end));
  const [slotMins, setSlotMins] = useState(shift.slotMins);

  function save() {
    const next = { start: fromHHMM(start), end: fromHHMM(end), slotMins };
    if (next.start === next.end) {
      toast("Start and end can't be the same time.");
      return;
    }
    setShift(next);
    toast(next.end < next.start ? "Night shift saved. Runs past midnight." : "Work hours saved.");
    onDone();
  }

  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
      <div className="flex flex-col gap-4 rounded-[var(--radius-action)] bg-page p-4 text-ink">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-[13px] text-ink-600">
            Starts
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="h-12 rounded-[var(--radius-input)] bg-surface px-3 text-[17px] font-semibold text-ink" />
          </label>
          <label className="flex flex-col gap-1 text-[13px] text-ink-600">
            Ends
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="h-12 rounded-[var(--radius-input)] bg-surface px-3 text-[17px] font-semibold text-ink" />
          </label>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] text-ink-600">Default slot length</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Default slot length">
            {SLOT_LENGTHS.map((m) => (
              <Chip key={m} selected={slotMins === m} onClick={() => setSlotMins(m)}>
                {fmtDuration(m)}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onDone}>Cancel</Button>
          <Button onClick={save} className={clsx("min-w-28")}>Save hours</Button>
        </div>
      </div>
    </motion.div>
  );
}
