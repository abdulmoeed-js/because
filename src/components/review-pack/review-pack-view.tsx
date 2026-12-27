"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Award, BadgeCheck, ClipboardCopy, FileDown, Lock } from "lucide-react";
import { toast } from "sonner";
import { PackDocument } from "@/components/review-pack/pack-document";
import { PackPicker } from "@/components/review-pack/pack-picker";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PillSelect } from "@/components/ui/pill-select";
import { Segmented } from "@/components/ui/segmented";
import { PageSkeleton } from "@/components/ui/skeleton";
import { track } from "@/lib/analytics";
import { cheer } from "@/lib/cheer";
import { useCounters } from "@/lib/counter-store";
import { useEntries } from "@/lib/entry-store";
import { starredIds, within } from "@/lib/insights";
import { fadeUp } from "@/lib/motion";
import { markFullInterest, useFullInterest } from "@/lib/full-interest";
import { useRecaps } from "@/lib/recap-store";
import { buildReviewPack, packInfo, FULL_PRICE, packPeriodLabel, packToText, packWins, setPackPicks, usePackPicks, type PackPeriod } from "@/lib/review-pack";
import { useClock } from "@/lib/use-clock";
import { openWinForm } from "@/lib/win-form";

type Step = "pick" | "preview";

/**
 * Review pack in two steps: pick and order the wins, then preview the finished pack.
 * Picking, ordering and the first three wins are free. The rest of the pack, the PDF and the copy are behind
 * the one-time price for the full app, which unlocks every pack for good. It is not on sale yet. There is no billing yet, so /review-pack?try=full opens the full pack for testing.
 */
export function ReviewPackView() {
  const now = useClock();
  const entries = useEntries();
  const counters = useCounters();
  const recaps = useRecaps();
  const picks = usePackPicks();
  const full = useSearchParams().get("try") === "full";
  const [step, setStep] = useState<Step>("pick");
  const [chosen, setChosen] = useState<PackPeriod | null>(null);
  if (!now) return <PageSkeleton />;

  const today = new Date(now);
  // Early in a quarter the review is usually about the one that just ended.
  const has = (p: PackPeriod) => within(entries, packInfo(p, today).span).length > 0;
  const period = chosen ?? (!has("quarter") && has("last_quarter") ? "last_quarter" : "quarter");
  const info = packInfo(period, today);
  const all = within(entries, info.span);
  const wins = packWins(entries, info.span, picks[info.key], starredIds(recaps));
  const pack = buildReviewPack(wins, counters, info.span);
  const title = `My review pack: ${info.title}`;

  function go(next: Step) {
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  function savePdf() {
    track("review_pack_exported", { format: "pdf", wins: wins.length, period });
    // The page title becomes the suggested file name.
    const before = document.title;
    document.title = `Review pack ${info.key}`;
    window.addEventListener("afterprint", () => { document.title = before; }, { once: true });
    window.print();
  }

  function copy() {
    navigator.clipboard.writeText(packToText(title, pack)).then(
      () => { track("review_pack_exported", { format: "copy", wins: wins.length, period }); cheer.copied(); },
      () => toast("Couldn't copy. Try again?"),
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 print:hidden">
        <PageHeader title="Review pack" />
        <Link href="/review" className="inline-flex min-h-11 w-fit items-center gap-1.5 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">
          <ArrowLeft className="size-4" strokeWidth={2} aria-hidden /> Back to my review
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <PillSelect label="Period" options={packPeriodLabel} value={period} onChange={setChosen} />
          {all.length > 0 && <Segmented label="Step" options={[{ id: "pick", label: "1. Pick wins" }, { id: "preview", label: "2. Preview" }]} value={step} onChange={go} className="min-w-0 flex-1 tablet:flex-none" />}
        </div>
      </div>

      {all.length === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <Award className="size-6 text-accent-strong" strokeWidth={1.75} aria-hidden />
          <p className="text-[17px] font-bold">No wins saved for {info.title}.</p>
          <p className="text-[15px] text-ink-600">Pick another period, or add a win. Your pack fills itself in from your record.</p>
          <Button type="button" onClick={() => openWinForm()}>Add a win</Button>
        </Card>
      ) : step === "pick" ? (
        <motion.div key={`pick-${info.key}`} variants={fadeUp} initial="hidden" animate="show">
          <PackPicker wins={wins} all={all} edited={Boolean(picks[info.key])} onChange={(ids) => setPackPicks(info.key, ids)} onNext={() => go("preview")} />
        </motion.div>
      ) : (
        <motion.div key={`preview-${info.key}`} variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
          {full && wins.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Button type="button" onClick={savePdf}><FileDown className="size-4" strokeWidth={1.75} aria-hidden /> Save as PDF</Button>
              <Button type="button" variant="secondary" onClick={copy}><ClipboardCopy className="size-4" strokeWidth={1.75} aria-hidden /> Copy text</Button>
              <span className="text-[15px] text-ink-600">You&apos;re trying the full pack. It is not on sale yet.</span>
            </div>
          )}
          {wins.length ? (
            <PackDocument title={title} pack={pack} full={full} lock={<PackOffer />} />
          ) : (
            <p className="text-[15px] text-ink-600">Your pack is empty. <button type="button" onClick={() => go("pick")} className="font-semibold text-accent-strong underline underline-offset-4">Pick some wins</button></p>
          )}
        </motion.div>
      )}
    </div>
  );
}

function PackOffer() {
  const interested = useFullInterest();
  return (
    <Card className="flex max-w-md flex-col items-start gap-3 bg-accent-ink! text-white shadow-[0_10px_30px_rgba(34,16,74,0.28)]">
      <p className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.04em] text-accent"><Lock className="size-4" aria-hidden /> Coming soon</p>
      <p className="text-[20px] font-bold leading-snug">Get every review pack</p>
      <p className="text-[15px] text-accent-soft">A PDF of every win you picked, what people said and your numbers. For this review and the next ones.</p>
      <p className="text-[15px]"><b className="text-[24px] font-black">{FULL_PRICE}</b> paid once<span className="block">No subscription. You pay nothing today.</span></p>
      <Button
        type="button"
        disabled={interested}
        onClick={() => { markFullInterest("review_pack"); toast("Thanks. This helps us decide when to sell it."); }}
      >
        {interested ? <><BadgeCheck className="size-4" aria-hidden /> Thanks, noted</> : "Tell us you want this"}
      </Button>
    </Card>
  );
}
