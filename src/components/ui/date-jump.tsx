"use client";

import { CalendarSearch } from "lucide-react";
import clsx from "clsx";

/** Opens the device's own date picker and jumps to the day picked. */
export function DateJump({ onPick, max, value = "", label, picked = false, className }: { onPick: (key: string) => void; max?: string; value?: string; label?: string; /** The date in the label is the one in use. */ picked?: boolean; className?: string }) {
  return (
    <label
      title={label ?? "Jump to a date"}
      className={clsx(
        "relative inline-flex h-11 min-w-11 flex-none items-center justify-center gap-1.5 overflow-hidden rounded-full text-[15px] font-semibold text-accent-strong ring-[1.5px] ring-inset transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-strong hover:bg-accent-soft",
        picked ? "bg-accent-soft ring-accent-strong" : "bg-page ring-outline",
        label && "px-3.5",
        className,
      )}
    >
      <CalendarSearch className={clsx("flex-none", label ? "size-4" : "size-5")} strokeWidth={1.75} aria-hidden />
      {label && <span aria-hidden>{label}</span>}
      <input
        type="date"
        aria-label={label ?? "Jump to a date"}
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
