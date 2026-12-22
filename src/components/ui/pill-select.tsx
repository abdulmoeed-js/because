import clsx from "clsx";
import { ChevronDown } from "lucide-react";

/** One short choice as a compact pill, using the device's own list. Filled when `on`. */
export function PillSelect<T extends string>({ label, options, value, onChange, on = false }: { label: string; options: Record<T, string>; value: T; onChange: (v: T) => void; on?: boolean }) {
  return (
    <span className={clsx("relative inline-flex w-fit flex-none items-center rounded-full text-[14px] font-semibold transition-colors", on ? "bg-accent text-accent-ink" : "bg-chip text-ink hover:bg-pressed")}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)} className="h-11 cursor-pointer appearance-none rounded-full bg-transparent pl-4 pr-9 [field-sizing:content]">
        {(Object.keys(options) as T[]).map((o) => (
          <option key={o} value={o}>{options[o]}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4" strokeWidth={2} aria-hidden />
    </span>
  );
}
