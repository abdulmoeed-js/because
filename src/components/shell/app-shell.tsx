"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import clsx from "clsx";
import { CalendarDays, FileText, Plus, Settings } from "lucide-react";
import { spring } from "@/lib/motion";

const nav = [
  { href: "/", label: "Log", icon: Plus },
  { href: "/recap", label: "Friday", icon: CalendarDays },
  { href: "/history", label: "History", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={clsx("font-display text-2xl font-black uppercase tracking-[-0.02em]", className)}>Because</span>
  );
}

/**
 * Responsive shell.
 * Phone: content + floating pill tab bar at the bottom.
 * Tablet/desktop: left sidebar, content capped at 1120 px.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <div className="min-h-dvh tablet:flex">
      <aside className="hidden tablet:flex tablet:w-60 tablet:flex-none tablet:flex-col tablet:gap-8 tablet:border-r tablet:border-line tablet:px-5 tablet:py-8">
        <Wordmark />
        <nav aria-label="Main" className="flex flex-col gap-1">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={clsx(
                "relative flex min-h-12 items-center gap-3 rounded-full px-4 text-[15px] font-medium",
                isActive(href) ? "text-ink" : "text-ink-600 hover:bg-chip",
              )}
            >
              {isActive(href) && (
                <motion.span layoutId="nav-active-side" transition={spring} className="absolute inset-0 rounded-full bg-pressed" />
              )}
              <Icon className="relative size-5" strokeWidth={1.75} aria-hidden />
              <span className="relative">{label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pb-32 pt-6 tablet:px-10 tablet:pb-12 tablet:pt-10">
        {children}
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-4 bottom-5 z-40 flex gap-1 rounded-full bg-white/80 p-1.5 shadow-[var(--shadow-float)] backdrop-blur-xl tablet:hidden"
      >
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className="relative flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-medium text-ink-600 aria-[current=page]:text-ink"
          >
            {isActive(href) && (
              <motion.span layoutId="nav-active" transition={spring} className="absolute inset-0 rounded-full bg-pressed" />
            )}
            <Icon className="relative size-5" strokeWidth={1.75} aria-hidden />
            <span className="relative">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
