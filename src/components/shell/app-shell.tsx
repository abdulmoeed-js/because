"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import clsx from "clsx";
import { CalendarDays, FileText, Plus, Settings, type LucideIcon } from "lucide-react";
import { spring } from "@/lib/motion";

const nav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Log", icon: Plus },
  { href: "/recap", label: "Friday", icon: CalendarDays },
  { href: "/history", label: "History", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={clsx("font-display text-2xl font-black uppercase tracking-[-0.02em] text-accent-strong", className)}>
      Because
    </span>
  );
}

/**
 * Layout for every screen size:
 * - Top bar with the purple wordmark.
 * - Floating dock centred at the bottom, like the macOS Dock. On pointer devices the icons
 *   magnify as the cursor passes over them (off when the user asks for reduced motion).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center px-4 tablet:px-10">
          <Link href="/" aria-label="Because, home" className="rounded-full">
            <Wordmark />
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1120px] px-4 pb-36 pt-2 tablet:px-10 tablet:pt-6">{children}</main>
      <Dock />
    </div>
  );
}

function Dock() {
  const path = usePathname();
  const mouseX = useMotionValue(Infinity);
  const reduce = useReducedMotion();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
      <motion.nav
        aria-label="Main"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ ...spring, delay: 0.1 }}
        onMouseMove={(e) => !reduce && mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="pointer-events-auto flex w-full max-w-[420px] items-end justify-between gap-1 rounded-[28px] border border-white/60 bg-white/70 px-2 py-2 shadow-[var(--shadow-float)] backdrop-blur-2xl tablet:w-auto tablet:justify-center tablet:gap-2 tablet:px-3"
      >
        {nav.map((item) => (
          <DockItem
            key={item.href}
            {...item}
            mouseX={mouseX}
            active={item.href === "/" ? path === "/" : path.startsWith(item.href)}
          />
        ))}
      </motion.nav>
    </div>
  );
}

function DockItem({
  href,
  label,
  icon: Icon,
  active,
  mouseX,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  mouseX: MotionValue<number>;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const distance = useTransform(mouseX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? x - (r.left + r.width / 2) : Infinity;
  });
  const size = useSpring(useTransform(distance, [-140, 0, 140], [48, 68, 48]), { stiffness: 380, damping: 26, mass: 0.2 });
  const iconSize = useSpring(useTransform(distance, [-140, 0, 140], [22, 30, 22]), { stiffness: 380, damping: 26, mass: 0.2 });

  return (
    <Link
      ref={ref}
      href={href}
      aria-current={active ? "page" : undefined}
      className="group relative flex flex-1 flex-col items-center gap-1 rounded-2xl outline-none tablet:flex-none"
    >
      {/* Hover label, like the macOS Dock (pointer devices only). */}
      <span className="pointer-events-none absolute -top-9 hidden rounded-full bg-ink px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-[var(--shadow-float)] transition-opacity group-hover:opacity-100 [@media(hover:hover)]:block">
        {label}
      </span>
      <motion.span
        style={{ width: size, height: size }}
        whileTap={{ scale: 0.88 }}
        className={clsx(
          "relative flex items-center justify-center rounded-2xl transition-colors group-focus-visible:ring-2 group-focus-visible:ring-accent-strong",
          active ? "bg-accent text-accent-ink" : "bg-chip text-ink group-hover:bg-pressed",
        )}
      >
        <motion.span style={{ width: iconSize, height: iconSize }} className="flex">
          <Icon className="size-full" strokeWidth={1.75} aria-hidden />
        </motion.span>
      </motion.span>
      <span className={clsx("text-[11px] font-medium leading-none tablet:hidden", active ? "text-ink" : "text-ink-600")}>{label}</span>
      {/* Running-app dot under the active item. */}
      <span className="flex h-1 items-center">
        {active && <motion.span layoutId="dock-dot" transition={spring} className="size-1 rounded-full bg-accent-strong" />}
      </span>
      <span className="sr-only">{active ? "(current page)" : ""}</span>
    </Link>
  );
}
