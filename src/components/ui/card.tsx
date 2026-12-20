import clsx from "clsx";

/** Pale grey surface card: 24 px corners, no border, no shadow. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx("rounded-[var(--radius-card)] bg-surface p-4 transition-[box-shadow,background-color] duration-300 hover:shadow-[0_10px_30px_rgba(75,42,156,0.08)] desktop:p-6", className)} {...props} />;
}

/** 44 px icon ring used at the start of list rows. */
export function IconRing({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "flex size-11 flex-none items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-strong",
        className,
      )}
    >
      {children}
    </span>
  );
}
