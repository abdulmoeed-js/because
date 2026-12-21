"use client";

import clsx from "clsx";

/**
 * Soft lavender surface card: 24 px corners, no border, no shadow at rest.
 * On hover a soft purple spotlight follows the pointer (desktop mice only).
 */
export function Card({ className, onPointerMove, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") {
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
          e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
        }
        onPointerMove?.(e);
      }}
      className={clsx(
        "spotlight rounded-[var(--radius-card)] bg-surface p-4 transition-[box-shadow,background-color] duration-300 hover:shadow-[0_10px_30px_rgba(75,42,156,0.08)] desktop:p-6",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** 44 px icon ring used at the start of list rows. */
export function IconRing({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "flex size-11 flex-none items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-strong transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105",
        className,
      )}
    >
      {children}
    </span>
  );
}
