import type { LucideIcon } from "lucide-react";

/** Switches Today between the wins list and the day hour by hour. */
export function ViewLink({ icon: Icon, onClick, children }: { icon: LucideIcon; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="-my-2 inline-flex min-h-11 w-fit items-center gap-1.5 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">
      <Icon className="size-4" strokeWidth={1.75} aria-hidden /> {children}
    </button>
  );
}
