"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Award, BadgeCheck, ChevronRight, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ReminderCard } from "@/components/recap/reminder-card";
import { DataCard } from "@/components/settings/data-card";
import { AccountCard } from "@/components/settings/account-card";
import { RolesCard } from "@/components/settings/roles-card";
import { useAuth } from "@/lib/auth";
import { useEntries } from "@/lib/entry-store";
import { markProInterest, useProInterest } from "@/lib/pro-interest";
import { fadeUp, spring } from "@/lib/motion";

/** What works today. Backup and email reminders join the list once accounts are open. */
const FREE = ["One-line log, proof and counters", "Weekly and monthly review drafts", "Messages to copy and paste", "10 AI writing fixes a week", "Ideas for your role", "Calendar and saved views", "Markdown, CSV and PDF export"];
const FREE_WITH_ACCOUNT = ["Backup to your account", "Email reminders"];
const PRO = ["Review pack for appraisal season", "Job search pack: CV bullets and interview stories", "Unlimited AI with a stronger model", "Everything in Free", "Extras: SMS and WhatsApp reminders, phone sign-in"];

export function SettingsView() {
  const entries = useEntries();
  const interested = useProInterest();
  const accountsOpen = useAuth().status !== "off";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="You" tabs="you" summary="Your account, reminders, role, plan and data." />
      <JumpNav />

      <div className="flex flex-col gap-4">
          <div id="account" className="scroll-mt-32"><AccountCard /></div>
          <div id="reminders" className="scroll-mt-32"><ReminderCard /></div>
          <RolesCard />

          <motion.div id="plan" className="scroll-mt-32" variants={fadeUp} initial="hidden" animate="show" transition={spring}>
            <Card className="relative flex flex-col gap-4 overflow-hidden bg-accent! text-accent-ink">
              <div aria-hidden className="absolute -right-12 -top-12 size-44 rounded-full bg-accent-soft/50" />
              <div className="relative flex items-center justify-between gap-3">
                <h2 className="text-[17px] font-bold">Your plan</h2>
                <span className="rounded-full bg-page/80 px-3 py-1 text-[13px] font-bold uppercase tracking-[0.04em] text-accent-strong">Free</span>
              </div>
              <div className="relative grid gap-3 tablet:grid-cols-2">
                <PlanList title="Free" items={accountsOpen ? [...FREE, ...FREE_WITH_ACCOUNT] : FREE} />
                <PlanList title="Pro · coming soon" items={PRO} pro />
              </div>
              <div className="relative flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="dark"
                  disabled={interested}
                  onClick={() => { markProInterest("plan"); toast("Thanks. This helps us decide what to build in Pro."); }}
                >
                  {interested ? <><BadgeCheck className="size-4" aria-hidden /> Thanks, noted</> : <><Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> I want Pro</>}
                </Button>
                <Link href="/review-pack" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[14px] font-bold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent-ink">
                  <Award className="size-4" strokeWidth={1.75} aria-hidden /> See a Review pack preview
                </Link>
                <span className="text-[13px] font-medium">About $6 a month or $48 a year.</span>
              </div>
            </Card>
          </motion.div>
          <div id="data" className="scroll-mt-32"><DataCard count={entries.length} /></div>
          <Card id="legal" className="flex scroll-mt-32 flex-col gap-1 p-2!">
            <LinkRow href="/privacy" icon={<ShieldCheck className="size-5" strokeWidth={1.75} aria-hidden />} label="Privacy policy" note="What we keep, and why we never share it with your employer" />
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

const sections = [["account", "Account"], ["reminders", "Reminders"], ["role", "Role"], ["plan", "Plan"], ["data", "Data"], ["legal", "Privacy"]] as const;

/** Sticky jump links. A pill slides to the section you are reading. */
function JumpNav() {
  const [current, setCurrent] = useState<string>("account");
  const lockUntil = useRef(0);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        // Right after a tap on a link, keep the section that was tapped.
        if (Date.now() < lockUntil.current) return;
        // The current section is the last one whose top is in the upper part of the screen.
        let id: string = sections[0][0];
        for (const [sid] of sections) {
          const el = document.getElementById(sid);
          if (el && el.getBoundingClientRect().top <= Math.max(200, window.innerHeight * 0.35)) id = sid;
        }
        // At the very bottom, the last section counts even if it is short.
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) id = sections[sections.length - 1][0];
        setCurrent(id);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <nav aria-label="On this page" className="sticky top-16 z-20 -mx-4 flex gap-2 overflow-x-auto bg-page/80 px-4 py-2 backdrop-blur [scrollbar-width:none] tablet:mx-0 tablet:rounded-full tablet:px-2">
      {sections.map(([id, label]) => {
        const on = current === id;
        return (
          <a
            key={id}
            href={`#${id}`}
            aria-current={on ? "location" : undefined}
            onClick={() => {
              lockUntil.current = Date.now() + 1000;
              setCurrent(id);
            }}
            className={clsx("relative inline-flex min-h-10 flex-none items-center rounded-full px-3.5 text-[14px] font-semibold transition-colors", on ? "text-accent-ink" : "bg-chip text-ink-600 hover:bg-accent-soft hover:text-accent-ink")}
          >
            {on && <motion.span layoutId="jump-pill" transition={spring} aria-hidden className="absolute inset-0 rounded-full bg-accent" />}
            <span className="relative">{label}</span>
          </a>
        );
      })}
    </nav>
  );
}
