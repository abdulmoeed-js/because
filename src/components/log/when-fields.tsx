"use client";

import { slotAt } from "@/lib/work-time";
import type { EntrySlot } from "@/lib/types";

/** Date and time the work was done. Uses the phone's own pickers. */
export function WhenFields({ value, onChange, idPrefix }: { value: EntrySlot; onChange: (s: EntrySlot) => void; idPrefix: string }) {
  const box = "h-11 w-full min-w-0 rounded-[14px] bg-chip px-3 text-[16px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent-strong";
  return (
    <div role="group" aria-label="When you did it" className="grid grid-cols-2 gap-2 tablet:max-w-[360px]">
      <label htmlFor={`${idPrefix}-date`} className="flex min-w-0 flex-col gap-1 text-[13px] font-semibold text-ink-600">
        Day I did it
        <input id={`${idPrefix}-date`} type="date" max={slotAt(new Date()).date} value={value.date} onChange={(e) => e.target.value && onChange({ ...value, date: e.target.value })} className={box} />
      </label>
      <label htmlFor={`${idPrefix}-time`} className="flex min-w-0 flex-col gap-1 text-[13px] font-semibold text-ink-600">
        Time
        <input id={`${idPrefix}-time`} type="time" value={value.start} onChange={(e) => e.target.value && onChange({ ...value, start: e.target.value.slice(0, 5), mins: 0 })} className={box} />
      </label>
    </div>
  );
}
