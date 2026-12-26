"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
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
 *   On pointer devices the icons magnify as the cursor passes (off with reduced motion).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Shortcuts />
      {/* Soft purple wash behind the top of every page. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] print:hidden bg-[radial-gradient(120%_100%_at_50%_0%,var(--color-accent-soft)_0%,rgba(238,231,255,0.45)_45%,transparent_100%)]" />
      <header className="sticky top-0 z-30 backdrop-blur-xl print:hidden">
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
    <Link href={you.href} aria-label={you.label} title={you.label} aria-current={active ? "page" : undefined} className={clsx("flex size-11 items-center justify-center rounded-full transition-colors", active ? "bg-accent text-accent-ink" : "text-accent-strong hover:bg-accent-soft")}>
      <you.icon className="size-6" strokeWidth={1.75} aria-hidden />
    </Link>
  );
}

function Dock() {
  const path = usePathname();
  const mouseX = useMotionValue(Infinity);
  const reduce = useReducedMotion();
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
        onMouseMove={(e) => features.dockMagnify && !reduce && mouseX.set(e.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className="pointer-events-auto flex w-full max-w-[360px] items-end justify-between gap-1 rounded-[28px] border border-white/60 bg-white/90 px-2 py-2 shadow-[var(--shadow-float)] backdrop-blur-2xl tablet:w-auto tablet:justify-center tablet:gap-3 tablet:px-4 desktop:gap-5 desktop:rounded-[32px] desktop:px-6 desktop:pt-3"
      >
        {sections.map((item) => (
          <DockItem key={item.href} href={item.href} label={item.label} icon={item.icon} shortcut={item.key} badge={item.href === "/history" ? total : 0} mouseX={mouseX} active={item.match(path)} />
        ))}
        <span aria-hidden className="mb-6 h-8 w-px self-end bg-line" />
        <NewButton mouseX={mouseX} onClick={() => openWinForm()} />
      </motion.nav>
    </div>
  );
}

function useMagnify(mouseX: MotionValue<number>, ref: React.RefObject<HTMLElement | null>) {
  const distance = useTransform(mouseX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? x - (r.left + r.width / 2) : Infinity;
  });
  const size = useSpring(useTransform(distance, [-140, 0, 140], [48, 68, 48]), { stiffness: 380, damping: 26, mass: 0.2 });
  const iconSize = useSpring(useTransform(distance, [-140, 0, 140], [22, 30, 22]), { stiffness: 380, damping: 26, mass: 0.2 });
  return { size, iconSize };
}

function NewButton({ mouseX, onClick }: { mouseX: MotionValue<number>; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { size, iconSize } = useMagnify(mouseX, ref);
  return (
    <button ref={ref} type="button" onClick={onClick} title={features.keyboardShortcuts ? "Add a win (N)" : "Add a win"} className="group relative flex flex-1 flex-col items-center gap-1 rounded-2xl outline-none tablet:flex-none desktop:min-w-[72px] desktop:gap-1.5">
      <motion.span
        style={{ width: size, height: size }}
        whileHover={{ rotate: 90 }}
        whileTap={{ scale: 0.88 }}
        transition={spring}
        className="flex items-center justify-center rounded-full bg-accent-strong text-white shadow-[0_6px_16px_rgba(75,42,156,0.35)] group-focus-visible:ring-2 group-focus-visible:ring-accent-strong group-focus-visible:ring-offset-2"
      >
        <motion.span style={{ width: iconSize, height: iconSize }} className="flex transition-transform duration-300 group-hover:-rotate-8">
          <Plus className="size-full" strokeWidth={2.25} aria-hidden />
        </motion.span>
      </motion.span>
      <span className="text-[13px] font-semibold leading-none text-accent-strong desktop:text-[13px]">Add win</span>
      <span className="h-1" />
    </button>
  );
}

function DockItem({
  href,
  label,
  icon: Icon,
  active,
  mouseX,
  shortcut,
  badge = 0,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  mouseX: MotionValue<number>;
  shortcut?: string;
  badge?: number;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const { size, iconSize } = useMagnify(mouseX, ref);

  return (
    <Link
      ref={ref}
      href={href}
      title={shortcut && features.keyboardShortcuts ? `${label} (${shortcut.toUpperCase()})` : label}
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
        {badge > 0 && (
          <motion.span
            key={badge}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 15 }}
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-strong px-1 text-[13px] font-bold text-white tabular ring-2 ring-white"
            aria-hidden
          >
            {badge > 9 ? "9+" : badge}
          </motion.span>
        )}
      </motion.span>
      {badge > 0 && <span className="sr-only">, {features.inbox ? `${badge} in your inbox` : `${badge} ${badge === 1 ? "win" : "wins"} missing what changed`}</span>}
      <span className={clsx("text-[13px] leading-none desktop:text-[13px]", active ? "font-semibold text-accent-strong" : "font-medium text-ink-600 group-hover:text-ink")}>{label}</span>
      {/* Running-app dot under the active item. */}
      <span className="flex h-1 items-center">
        {active && <motion.span layoutId="dock-dot" transition={spring} className="size-1 rounded-full bg-accent-strong" />}
      </span>
    </Link>
  );
}
