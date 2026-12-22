"use client";

import Link from "next/link";
import { useMemo } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Award, BadgeCheck, Lock, Quote, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEntries } from "@/lib/entry-store";
import { useCounters } from "@/lib/counter-store";
import { useClock } from "@/lib/use-clock";
import { buildReviewPack } from "@/lib/review-pack";
import { markProInterest, useProInterest } from "@/lib/pro-interest";
import { fadeUp, spring } from "@/lib/motion";
import { features } from "@/lib/features";

/**
 * Review pack preview. The top of the pack (period, stats, top 3 wins) is real and free to see.
 * Themes, quotes and numbers are the Pro part: shown blurred behind an "I want Pro" card.
 */
export function ReviewPackView() {
  const now = useClock();
  const entries = useEntries();
  const counters = useCounters();
  const interested = useProInterest();
  const pack = useMemo(() => (now ? buildReviewPack(entries, counters, new Date(now)) : null), [entries, counters, now]);

  if (!now || !pack) return <PageSkeleton />;

  const empty = pack.stats.wins === 0;
  const stats = [
    { n: pack.stats.wins, label: pack.stats.wins === 1 ? "win" : "wins" },
    { n: pack.stats.withResult, label: "with a result" },
    { n: pack.stats.withEvidence, label: "with evidence" },
    { n: pack.stats.quotes, label: pack.stats.quotes === 1 ? "quote" : "quotes" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Review pack" tabs="record" summary={`Your quarter, ready for appraisal season. ${pack.period}.`} />

      <Link href="/review" className="-mt-2 inline-flex min-h-10 w-fit items-center gap-1.5 text-[14px] font-semibold text-accent-strong underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" strokeWidth={2} aria-hidden /> Back to my review draft
      </Link>

      {empty ? (
        <Card className="flex flex-col items-start gap-3">
          <Award className="size-6 text-accent-strong" strokeWidth={1.75} aria-hidden />
          <p className="text-[17px] font-bold">Your pack fills itself as you log.</p>
          <p className="text-[15px] text-ink-600">Log a few wins with a result and they show up here, ready to paste into your self-review.</p>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-[15px] font-bold text-accent-ink">Log a win</Link>
        </Card>
      ) : (
        <motion.div variants={fadeUp} initial="hidden" animate="show" transition={spring} className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <h2 className="text-[17px] font-bold">This quarter at a glance</h2>
            <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse gap-1 rounded-[18px] bg-page p-3">
                  <dt className="text-[13px] font-semibold text-ink-600">{s.label}</dt>
                  <dd className="text-[28px] font-black leading-none tabular text-accent-strong">{s.n}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-[17px] font-bold">Top wins</h2>
            {pack.highlights.length ? (
              <ol className="flex flex-col gap-2">
                {pack.highlights.map((h, i) => (
                  <li key={i} className="flex gap-3 rounded-[18px] bg-page p-3 text-[15px] leading-snug">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-accent-ink">{i + 1}</span>
                    {h}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[15px] text-ink-600">Add a result to a win and your strongest ones show here. <Link href={features.inbox ? "/inbox" : "/recap"} className="font-semibold text-accent-strong underline underline-offset-4">{features.inbox ? "Open your inbox" : "Open your Friday recap"}</Link></p>
            )}
            {pack.leftOut > 0 && <p className="text-[13px] text-ink-600">{pack.leftOut} confidential {pack.leftOut === 1 ? "win is" : "wins are"} left out of the pack.</p>}
          </Card>

          <div className="relative min-h-[460px]">
            <div aria-hidden inert className="pointer-events-none flex select-none flex-col gap-4 blur-[6px]">
              <Card className="flex flex-col gap-2">
                <h2 className="text-[17px] font-bold">Themes</h2>
                {(pack.themes.length ? pack.themes : [{ type: "x", label: "Decisions I shaped", items: ["Because I…"] }]).slice(0, 3).map((t) => (
                  <p key={t.type} className="text-[15px]"><b>{t.label}</b> · {t.items.length} wins</p>
                ))}
              </Card>
              <Card className="flex flex-col gap-2">
                <h2 className="flex items-center gap-2 text-[17px] font-bold"><Quote className="size-4" aria-hidden /> What people said</h2>
                <p className="text-[15px]">{pack.quotes[0]?.text ?? "“This saved our launch.”"}</p>
              </Card>
              <Card className="flex flex-col gap-2">
                <h2 className="text-[17px] font-bold">By the numbers</h2>
                <p className="text-[15px]">{pack.numbers[0] ?? "Requests handled: 42"}</p>
              </Card>
            </div>
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <Card className="flex max-w-md flex-col items-start gap-3 bg-accent! text-accent-ink shadow-[0_10px_30px_rgba(75,42,156,0.18)]">
                <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.04em]"><Lock className="size-4" aria-hidden /> Pro · coming soon</p>
                <p className="text-[17px] font-bold leading-snug">The full pack groups your wins into themes, pulls in what people said and adds your numbers.</p>
                <p className="text-[14px]">Copy it into your self-review or download it as a PDF. Built on your device from your record.</p>
                <Button
                  type="button"
                  variant="dark"
                  disabled={interested}
                  onClick={() => { markProInterest("review_pack"); toast("Thanks! You'll be first to know when the Review pack opens."); }}
                >
                  {interested ? <><BadgeCheck className="size-4" aria-hidden /> You&apos;re on the list</> : <><Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> I want Pro</>}
                </Button>
              </Card>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
