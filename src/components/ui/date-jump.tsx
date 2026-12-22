"use client";

import { CalendarSearch } from "lucide-react";
import clsx from "clsx";

/** Opens the device's own date picker and jumps to the day picked. */
export function DateJump({ onPick, max, value = "", label, className }: { onPick: (key: string) => void; max?: string; value?: string; label?: string; className?: string }) {
  return (
    <label
      title="Jump to a date"
      className={clsx(
        "relative inline-flex h-11 min-w-11 flex-none items-center justify-center gap-1.5 overflow-hidden rounded-full bg-chip text-[14px] font-semibold text-accent-strong transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-strong hover:bg-pressed",
        label && "min-[430px]:px-3.5",
        className,
      )}
    >
      <CalendarSearch className="size-5 flex-none" strokeWidth={1.75} aria-hidden />
      {label && <span aria-hidden className="max-[429px]:hidden">{label}</span>}
      <input
        type="date"
        aria-label="Jump to a date"
        max={max}
        value={value}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            // Older browsers open their own picker, or let you type the date.
          }
        }}
        onChange={(e) => {
          const key = e.target.value;
          // Typing a year passes through dates like 0002, and typing ignores max.
          if (key >= "2000-01-01" && (!max || key <= max)) onPick(key);
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  );
}
