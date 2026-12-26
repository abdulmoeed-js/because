"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { motion } from "motion/react";
import clsx from "clsx";
import { Plus, type LucideIcon } from "lucide-react";
import { spring } from "@/lib/motion";
import { features } from "@/lib/features";
import { openWinForm } from "@/lib/win-form";
import { WinSheet } from "@/components/log/win-sheet";
import { AccountPill } from "@/components/auth/account-pill";
import { sections, you } from "@/components/shell/nav";
import { useAuth } from "@/lib/auth";
import { useInbox } from "@/lib/inbox";
import { useClock } from "@/lib/use-clock";
import { useKeyboardOpen } from "@/lib/use-media";

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/** Single-key shortcuts on keyboards: T Today, R Record, V Review, Y You, N new win, / search. */
function Shortcuts() {
  const router = useRouter();
  useEffect(() => {
    if (!features.keyboardShortcuts) return;
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
      const k = e.key.toLowerCase();
      const s = [...sections, you].find((x) => x.key === k);
      if (s) {
        e.preventDefault();
        router.push(s.href);
      } else if (k === "n") {
        e.preventDefault();
        openWinForm();
      } else if (k === "/") {
        const search = document.querySelector<HTMLInputElement>("[data-search]");
        if (search) {
          e.preventDefault();
          search.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return null;
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={clsx("font-display text-[24px] font-black uppercase tracking-[-0.02em] text-accent-strong", className)}>
      Because
    </span>
  );
}

/**
 * One column on every screen size (up to 1040 px of content on laptops, used edge to edge), with:
 * - a top bar holding the purple wordmark and your account and You;
 * - a floating dock (it steps aside while the on-screen keyboard is open) with the three places (Today, Record, Review) and an Add win button.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Shortcuts />
      <header className="sticky top-0 z-30 bg-page/90 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-4 tablet:px-10">
          <Link href="/" aria-label="Because, home" className="rounded-full">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-2">
            <AccountPill />
            <YouLink />
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1120px] px-4 pb-36 pt-2 outline-none tablet:px-10 tablet:pt-4 print:p-0">{children}</main>
      <Dock />
      <WinSheet />
    </div>
  );
}

/** You, top right on every screen. Once signed in, the account initial does this job. */
function YouLink() {
  const active = you.match(usePathname());
  if (useAuth().status === "in") return null;
  return (
    <Link href={you.href} aria-label={you.label} title={you.label} aria-current={active ? "page" : undefined} className={clsx("flex size-11 items-center justify-center rounded-full transition-colors", active ? "bg-accent-soft text-accent-strong" : "text-accent-strong hover:bg-accent-soft")}>
      <you.icon className="size-6" strokeWidth={1.75} aria-hidden />
    </Link>
  );
}

function Dock() {
  const path = usePathname();
  const { total } = useInbox(useClock());
  const keyboard = useKeyboardOpen();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex print:hidden justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))]">
      {/* Content fades out before it reaches the dock, so rows never show half-covered behind it. */}
      {!keyboard && <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-page from-45% to-transparent" />}
      <motion.nav
        aria-label="Main"
        initial={{ y: 40, opacity: 0 }}
        animate={keyboard ? { y: 140, opacity: 0 } : { y: 0, opacity: 1 }}
        transition={spring}
        inert={keyboard}
        className="pointer-events-auto flex w-full max-w-[400px] items-center gap-1 rounded-[28px] bg-page py-2 pl-2 pr-3 shadow-[0_0_0_1px_var(--color-line),0_12px_32px_rgba(75,42,156,0.16)] desktop:max-w-[480px]"
      >
        {sections.map((item) => (
          <DockItem key={item.href} href={item.href} label={item.label} icon={item.icon} shortcut={item.key} badge={item.href === "/history" ? total : 0} active={item.match(path)} />
        ))}
        <motion.button
          type="button"
          onClick={() => openWinForm()}
          title={features.keyboardShortcuts ? "Add a win (N)" : "Add a win"}
          whileTap={{ scale: 0.95 }}
          transition={spring}
          className="flex h-[52px] flex-[1.25] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-3 text-[15px] font-bold text-accent-ink transition-shadow hover:shadow-[0_8px_20px_rgba(75,42,156,0.28)]"
        >
          <Plus className="size-5 flex-none" strokeWidth={2.25} aria-hidden /> Add win
        </motion.button>
      </motion.nav>
    </div>
  );
}

function DockItem({ href, label, icon: Icon, active, shortcut, badge }: { href: string; label: string; icon: LucideIcon; active: boolean; shortcut?: string; badge: number }) {
  return (
    <Link
      href={href}
      title={shortcut && features.keyboardShortcuts ? `${label} (${shortcut.toUpperCase()})` : label}
      aria-current={active ? "page" : undefined}
      className="group flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl"
    >
      <span className={clsx("relative flex h-8 w-[52px] items-center justify-center rounded-full transition-colors", active ? "text-accent-strong" : "text-ink-600 group-hover:bg-surface")}>
        {active && <motion.span layoutId="dock-on" transition={spring} aria-hidden className="absolute inset-0 rounded-full bg-accent-soft" />}
        <Icon className="relative size-[22px]" strokeWidth={1.75} aria-hidden />
        {badge > 0 && (
          <motion.span
            key={badge}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 15 }}
            className="absolute -top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-strong px-1 text-[13px] font-bold text-white tabular ring-2 ring-white"
            aria-hidden
          >
            {badge > 9 ? "9+" : badge}
          </motion.span>
        )}
      </span>
      {badge > 0 && <span className="sr-only">, {features.inbox ? `${badge} in your inbox` : `${badge} ${badge === 1 ? "win" : "wins"} missing what changed`}</span>}
      <span className={clsx("text-[13px] font-semibold leading-none", active ? "text-accent-strong" : "text-ink-600 group-hover:text-ink")}>{label}</span>
    </Link>
  );
}
