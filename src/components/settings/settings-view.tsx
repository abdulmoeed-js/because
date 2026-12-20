"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { BadgeCheck, Briefcase, ChevronRight, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Card, IconRing } from "@/components/ui/card";
import { PageHeader } from "@/components/shell/page-header";
import { Chip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { ReminderCard } from "@/components/recap/reminder-card";
import { DataCard } from "@/components/settings/data-card";
import { AccountCard } from "@/components/settings/account-card";
import { rolePacks, roleStore, useRole } from "@/lib/role-packs";
import { useEntries } from "@/lib/entry-store";
import { localValue } from "@/lib/local-value";
import { track } from "@/lib/analytics";
import { fadeUp, spring } from "@/lib/motion";

const proInterest = localValue<boolean>("because.pro-interest.v1", false);

const FREE = ["One-line log, proof and counters", "Backup to your account", "Friday recap and weekly update", "Email and push reminders", "10 AI English fixes a week", "Markdown, CSV and PDF export"];
const PRO = ["Everything in Free", "SMS and WhatsApp reminders", "Unlimited AI with a stronger model", "Review pack for appraisal season", "Sign in with your phone number"];

export function SettingsView() {
  const role = useRole();
  const entries = useEntries();
  const interested = useSyncExternalStore(proInterest.subscribe, proInterest.get, () => false);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="You" summary="Your account, reminders, role, plan and data." />
      <nav aria-label="On this page" className="sticky top-16 z-20 -mx-4 flex gap-2 overflow-x-auto bg-page/80 px-4 py-2 backdrop-blur [scrollbar-width:none] tablet:mx-0 tablet:rounded-full tablet:px-2">
        {[["account", "Account"], ["reminders", "Reminders"], ["role", "Role"], ["plan", "Plan"], ["data", "Data"], ["legal", "Privacy"]].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="inline-flex min-h-10 flex-none items-center rounded-full bg-chip px-3.5 text-[14px] font-semibold text-ink-600 transition-colors hover:bg-accent-soft hover:text-accent-ink">{label}</a>
        ))}
      </nav>

      <div className="flex flex-col gap-4">
          <div id="account" className="scroll-mt-32"><AccountCard /></div>
          <div id="reminders" className="scroll-mt-32"><ReminderCard /></div>
          <Card id="role" className="flex scroll-mt-32 flex-col gap-4">
            <div className="flex items-center gap-3">
              <IconRing><Briefcase className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
              <div>
                <h2 className="text-[17px] font-bold text-ink">Your role</h2>
                <p className="text-[13px] text-ink-600">Changes suggestions, counters and helper words. Optional.</p>
              </div>
            </div>
            <div role="group" aria-label="Role" className="flex flex-wrap gap-2">
              {rolePacks.map((p) => (
                <Chip key={p.id} selected={p.id === role.id} onClick={() => { roleStore.set(p.id); toast(`Suggestions set for ${p.label}.`); }}>{p.label}</Chip>
              ))}
            </div>
          </Card>

          <motion.div id="plan" className="scroll-mt-32" variants={fadeUp} initial="hidden" animate="show" transition={spring}>
            <Card className="relative flex flex-col gap-4 overflow-hidden bg-accent! text-accent-ink">
              <div aria-hidden className="absolute -right-12 -top-12 size-44 rounded-full bg-accent-soft/50" />
              <div className="relative flex items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold">Your plan</h2>
                <span className="rounded-full bg-page/80 px-3 py-1 text-[13px] font-bold uppercase tracking-[0.04em] text-accent-strong">Free</span>
              </div>
              <div className="relative grid gap-3 tablet:grid-cols-2">
                <PlanList title="Free" items={FREE} />
                <PlanList title="Pro · coming soon" items={PRO} pro />
              </div>
              <div className="relative flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="dark"
                  disabled={interested}
                  onClick={() => { proInterest.set(true); track("pro_interest"); toast("Thanks! You'll be first to know when Pro opens."); }}
                >
                  {interested ? <><BadgeCheck className="size-4" aria-hidden /> You&apos;re on the list</> : <><Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> I want Pro</>}
                </Button>
                <span className="text-[13px] font-medium">About $6 a month or $48 a year.</span>
              </div>
            </Card>
          </motion.div>
          <div id="data" className="scroll-mt-32"><DataCard count={entries.length} /></div>
          <Card id="legal" className="flex scroll-mt-32 flex-col gap-1 p-2!">
            <LinkRow href="/privacy" icon={<ShieldCheck className="size-5" strokeWidth={1.75} aria-hidden />} label="Privacy policy" note="Your employer can't see your record" />
            <LinkRow href="/terms" icon={<MessageCircle className="size-5" strokeWidth={1.75} aria-hidden />} label="Terms of use" note="The simple rules" />
          </Card>
      </div>
    </div>
  );
}

function PlanList({ title, items, pro }: { title: string; items: string[]; pro?: boolean }) {
  return (
    <div className={clsx("rounded-[18px] p-4", pro ? "bg-accent-ink text-white" : "bg-page/80 text-ink")}>
      <p className={clsx("text-[13px] font-bold uppercase tracking-[0.04em]", pro ? "text-accent" : "text-accent-strong")}>{title}</p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {items.map((i) => (
          <li key={i} className="flex items-start gap-2 text-[14px] leading-snug">
            <BadgeCheck className={clsx("mt-0.5 size-4 shrink-0", pro ? "text-accent" : "text-accent-strong")} strokeWidth={1.75} aria-hidden />
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LinkRow({ href, icon, label, note }: { href: string; icon: React.ReactNode; label: string; note: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-[18px] p-3 transition-colors hover:bg-accent-soft/60">
      <span className="text-accent-strong">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        <span className="text-[13px] text-ink-600">{note}</span>
      </span>
      <ChevronRight className="size-5 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
