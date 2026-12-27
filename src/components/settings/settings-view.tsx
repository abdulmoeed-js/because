"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { BadgeCheck, Check, ChevronRight, MessageCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ReminderCard } from "@/components/recap/reminder-card";
import { DataCard } from "@/components/settings/data-card";
import { AccountCard } from "@/components/settings/account-card";
import { RolesCard } from "@/components/settings/roles-card";
import { useAuth } from "@/lib/auth";
import { setShowCounters, useShowCounters } from "@/lib/hours-store";
import { useEntries } from "@/lib/entry-store";
import { markFullInterest, useFullInterest } from "@/lib/full-interest";
import { FULL_PRICE } from "@/lib/review-pack";
import { fadeUp, spring } from "@/lib/motion";

/** Three lines each: enough to compare, short enough to read. */
const FREE = ["Unlimited wins, links and quotes", "Weekly and monthly reviews", "10 AI writing fixes a week"];
const FULL = ["Every review pack, for this review and the next ones", "All your picked wins, what people said and your numbers", "Save as a PDF or copy the text"];

export function SettingsView() {
  const entries = useEntries();
  const interested = useFullInterest();
  const counters = useShowCounters();
  const accountsOpen = useAuth().status !== "off";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="You" summary="Your reminder, role, plan and data." />
      <div className="flex flex-col gap-4">
          {accountsOpen && <div id="account" className="scroll-mt-20"><AccountCard /></div>}
          <div id="reminders" className="scroll-mt-20"><ReminderCard /></div>
          <RolesCard />
          <Card className="flex items-center gap-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[17px] font-bold text-ink">Counters on Today</span>
              <span className="text-[15px] text-ink-600">Count work you repeat, like tickets solved. Your counts are kept if you turn this off.</span>
            </span>
            <Switch on={counters} label="Counters on Today" onToggle={() => setShowCounters(!counters)} />
          </Card>

          <motion.div id="plan" className="scroll-mt-20" variants={fadeUp} initial="hidden" animate="show" transition={spring}>
            <div className="grid gap-3 tablet:grid-cols-2">
              <Card className="flex flex-col gap-3">
                <h2 className="text-[20px] font-bold">Free</h2>
                <PlanList items={FREE} />
              </Card>
              <Card className="flex flex-col gap-3 bg-accent-ink! text-white">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[20px] font-bold">Full app</h2>
                  <span className="text-[15px] font-semibold text-accent">Coming soon</span>
                </div>
                <p className="text-[15px] text-accent-soft"><b className="text-[24px] font-black text-white">{FULL_PRICE}</b> paid once. No subscription.</p>
                <PlanList items={FULL} dark />
                <Button type="button" className="mt-1 w-full" disabled={interested} onClick={() => { markFullInterest("plan"); toast("Thanks. This helps us decide when to sell it."); }}>
                  {interested ? <><BadgeCheck className="size-4" aria-hidden /> Thanks, noted</> : "Tell us you want this"}
                </Button>
              </Card>
            </div>
          </motion.div>
          <div id="data" className="scroll-mt-20"><DataCard count={entries.length} /></div>
          <Card id="legal" className="flex scroll-mt-20 flex-col gap-1 p-2!">
            <LinkRow href="/privacy" icon={<ShieldCheck className="size-5" strokeWidth={1.75} aria-hidden />} label="Privacy policy" note="What we keep, and why we never share it with your employer" />
            <LinkRow href="/terms" icon={<MessageCircle className="size-5" strokeWidth={1.75} aria-hidden />} label="Terms of use" note="The simple rules" />
          </Card>
      </div>
    </div>
  );
}

function PlanList({ items, dark }: { items: string[]; dark?: boolean }) {
  return (
    <ul className="flex flex-1 flex-col gap-2.5">
      {items.map((i) => (
        <li key={i} className="flex items-start gap-2.5 text-[15px] leading-snug">
          <Check className={clsx("mt-0.5 size-4 flex-none", dark ? "text-accent" : "text-accent-strong")} strokeWidth={2} aria-hidden /> {i}
        </li>
      ))}
    </ul>
  );
}

function LinkRow({ href, icon, label, note }: { href: string; icon: React.ReactNode; label: string; note: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-[18px] p-3 transition-colors hover:bg-accent-soft/60">
      <span className="text-accent-strong">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        <span className="text-[15px] text-ink-600">{note}</span>
      </span>
      <ChevronRight className="size-5 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
