import clsx from "clsx";

/** A shimmering placeholder block. The shimmer stops when reduced motion is on. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("shimmer rounded-[var(--radius-card)] bg-chip", className)} />;
}

/** Page placeholder while the clock and local data load: a header, a bar and a few rows. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-5">
      <Skeleton className="h-9 w-40 rounded-full!" />
      <Skeleton className="h-4 w-72 max-w-full rounded-full!" />
      <Skeleton className="h-12 rounded-full!" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16" />
      ))}
    </div>
  );
}
