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
import { CalendarDays, Clock, FileText, Plus, Settings, type LucideIcon } from "lucide-react";
import { spring } from "@/lib/motion";
import { AccountPill } from "@/components/auth/account-pill";

const nav: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Log", icon: Plus },
  { href: "/hours", label: "Hours", icon: Clock },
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
 * - Floating dock centred at the bottom, like the macOS Dock, with a label under every icon.
 *   On pointer devices the icons magnify as the cursor passes over them (off with reduced motion).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      {/* Soft purple wash behind the top of every page. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] print:hidden bg-[radial-gradient(120%_100%_at_50%_0%,var(--color-accent-soft)_0%,rgba(238,231,255,0.45)_45%,transparent_100%)]" />
      <header className="sticky top-0 z-30 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-4 tablet:px-10">
          <Link href="/" aria-label="Because, home" className="rounded-full">
            <Wordmark />
          </Link>
          <AccountPill />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto outline-none w-full max-w-[1120px] px-4 pb-44 pt-2 tablet:px-10 tablet:pt-6 print:p-0">{children}</main>
      <Dock />
    </div>
  );
}

function Dock() {
  const path = usePathname();
  const mouseX = useMotionValue(Infinity);
  const reduce = useReducedMotion();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex print:hidden justify-center px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
      <motion.nav
        aria-label="Main"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ ...spring, delay: 0.1 }}
        onMouseMove={(e) => !reduce && mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="pointer-events-auto flex w-full max-w-[420px] items-end justify-between gap-1 rounded-[28px] border border-white/60 bg-white/75 px-2 py-2 shadow-[var(--shadow-float)] backdrop-blur-2xl tablet:w-auto tablet:justify-center tablet:gap-3 tablet:px-4 desktop:gap-5 desktop:rounded-[32px] desktop:px-6 desktop:pt-3"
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
      className="group relative flex flex-1 flex-col items-center gap-1 rounded-2xl outline-none tablet:flex-none desktop:min-w-[72px] desktop:gap-1.5"
    >
      <motion.span
        style={{ width: size, height: size }}
        whileTap={{ scale: 0.88 }}
        className={clsx(
          "relative flex items-center justify-center rounded-2xl transition-colors group-focus-visible:ring-2 group-focus-visible:ring-accent-strong",
          active ? "bg-accent text-accent-ink shadow-[0_6px_16px_rgba(75,42,156,0.25)]" : "bg-accent-soft text-accent-strong group-hover:bg-accent/60",
        )}
      >
        <motion.span style={{ width: iconSize, height: iconSize }} className="flex">
          <Icon className="size-full" strokeWidth={1.75} aria-hidden />
        </motion.span>
      </motion.span>
      <span className={clsx("text-[11px] leading-none desktop:text-[13px]", active ? "font-semibold text-accent-strong" : "font-medium text-ink-600 group-hover:text-ink")}>{label}</span>
      {/* Running-app dot under the active item. */}
      <span className="flex h-1 items-center">
        {active && <motion.span layoutId="dock-dot" transition={spring} className="size-1 rounded-full bg-accent-strong" />}
      </span>
      <span className="sr-only">{active ? "(current page)" : ""}</span>
    </Link>
  );
}
