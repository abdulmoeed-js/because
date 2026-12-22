"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import clsx from "clsx";
import { subTabs } from "@/components/shell/nav";
import { spring } from "@/lib/motion";
import { features } from "@/lib/features";
import { useInbox } from "@/lib/inbox";
import { useClock } from "@/lib/use-clock";

/**
 * The same header on every screen: title, a one-line summary, optional actions on the right,
 * and the place's view switch (List/Hours, All wins/Friday recap) in the same spot each time.
 */
export function PageHeader({
  title,
  eyebrow,
  summary,
  actions,
  tabs,
}: {
  title: React.ReactNode;
  /** Small line above the title, e.g. the date. */
  eyebrow?: React.ReactNode;
  summary?: React.ReactNode;
  actions?: React.ReactNode;
  tabs?: keyof typeof subTabs;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          {eyebrow && <p className="mb-0.5 text-[15px] font-semibold text-accent-strong">{eyebrow}</p>}
          <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.015em] tablet:text-[32px] tablet:leading-[38px]">{title}</h1>
          {summary && <div className="mt-1 text-[15px] text-ink-600">{summary}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {tabs && <ViewSwitch tabs={tabs} />}
    </div>
  );
}

export function ViewSwitch({ tabs }: { tabs: keyof typeof subTabs }) {
  const path = usePathname();
  const items = subTabs[tabs];
  const { total } = useInbox(useClock());
  return (
    <nav aria-label="Views" className="flex w-full overflow-x-auto rounded-full bg-chip p-1 [scrollbar-width:none] tablet:w-fit">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "relative flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 min-[360px]:px-3 tablet:px-4 text-[14px] font-semibold transition-colors tablet:flex-none",
              active ? "text-accent-ink" : "text-ink-600 hover:text-ink",
            )}
          >
            {active && <motion.span layoutId={`view-${tabs}`} transition={spring} className="absolute inset-0 rounded-full bg-page shadow-[0_1px_2px_rgba(14,15,12,0.06),0_4px_12px_rgba(75,42,156,0.12)]" />}
            <Icon className={clsx("relative size-4", items.length > 3 ? "hidden tablet:block" : "max-[359px]:hidden")} strokeWidth={1.75} aria-hidden />
            <span className="relative">{label}</span>
            {href === (features.inbox ? "/inbox" : "/recap") && total > 0 && (
              <motion.span key={total} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={spring} className="relative rounded-full bg-accent-strong px-1.5 text-[13px] font-bold text-white tabular">
                {total}
              </motion.span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
