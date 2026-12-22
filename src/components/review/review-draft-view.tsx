"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Award, ChevronRight, ClipboardCopy, FileText, Loader2, Lock, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Segmented } from "@/components/ui/segmented";
import { PageSkeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { aiUsage, FREE_WEEKLY, useAiUsedThisWeek } from "@/lib/ai-usage";
import { track } from "@/lib/analytics";
import { cheer } from "@/lib/cheer";
import { addDays, dayKey } from "@/lib/days";
import { startOfWeek, useEntries } from "@/lib/entry-store";
import { download } from "@/lib/history";
import { monthSpan, monthTitle, starredIds, within, type Span } from "@/lib/insights";
import { fadeUp, spring } from "@/lib/motion";
import { useRecaps, weekKey, weekRange } from "@/lib/recap-store";
import { MAX_ANSWER } from "@/lib/review-ai";
import { buildDraft, draftToText, editKey, QUESTIONS, setReviewEdit, useReviewEdits, type Draft, type QuestionId } from "@/lib/review-draft";
import { useClock } from "@/lib/use-clock";

type Period = "week" | "month" | "last_month";
const PERIODS: { id: Period; label: string }[] = [
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "last_month", label: "Last month" },
];

/** What a period covers, its title, and the key its edits are saved under. */
function periodOf(p: Period, now: Date): { span: Span; title: string; key: string } {
  if (p === "week") {
    const monday = startOfWeek(now);
    return { span: { from: dayKey(monday), to: dayKey(addDays(monday, 7)) }, title: weekRange(now), key: `week-${weekKey(now)}` };
  }
  const back = p === "month" ? 0 : 1;
  const span = monthSpan(now, back);
  return { span, title: monthTitle(now, back), key: `month-${span.from.slice(0, 7)}` };
}

/** Five review questions, already answered from the person's own wins. Every answer can be edited. */
export function ReviewDraftView() {
  const now = useClock();
  const entries = useEntries();
  const recaps = useRecaps();
  const edits = useReviewEdits();
  const [period, setPeriod] = useState<Period>("month");
  const today = now ? dayKey(new Date(now)) : "";

  const { info, wins, base } = useMemo(() => {
    const [y, m, d] = today ? today.split("-").map(Number) : [2000, 1, 1];
    const info = periodOf(period, new Date(y, m - 1, d));
    const wins = within(entries, info.span);
    return { info, wins, base: buildDraft(wins, starredIds(recaps)) };
  }, [entries, recaps, period, today]);

  if (!now) return <PageSkeleton />;

  const draft = Object.fromEntries(QUESTIONS.map((q) => [q.id, edits[editKey(info.key, q.id)] ?? base[q.id]])) as Draft;
  const hasText = QUESTIONS.some((q) => draft[q.id].trim());
  const hidden = wins.filter((e) => e.confidential).length;
  const title = `My review: ${info.title}`;

  function save(q: QuestionId, text: string) {
    setReviewEdit(editKey(info.key, q), text === base[q] ? null : text);
  }
  function copy() {
    navigator.clipboard.writeText(draftToText(title, draft, "plain")).then(
      () => { track("review_exported", { format: "copy", period }); cheer.copied(); },
      () => toast("Couldn't copy. Try again?"),
    );
  }
  function downloadMd() {
    download(`because-review-${info.key}.md`, draftToText(title, draft, "md"), "text/markdown;charset=utf-8");
    track("review_exported", { format: "md", period });
    toast("Review downloaded. It's yours to share, or not.");
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Review" tabs="record" summary="Your wins, turned into a first draft. Change anything you like." />
      <Segmented label="Period" options={PERIODS} value={period} onChange={setPeriod} />

      <motion.div key={info.key} variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
        <p className="text-[15px] text-ink-600">
          <span className="font-semibold text-ink">{info.title}</span> · {wins.length === 0 ? "no wins saved yet, so the answers start empty" : `written from ${wins.length - hidden} ${wins.length - hidden === 1 ? "win" : "wins"}`}
          {hidden > 0 && `. ${hidden} confidential ${hidden === 1 ? "win is" : "wins are"} left out`}
        </p>

        {QUESTIONS.map((q) => (
          <Answer
            key={q.id}
            question={q}
            text={draft[q.id]}
            edited={edits[editKey(info.key, q.id)] != null}
            onChange={(t) => save(q.id, t)}
            onReset={() => setReviewEdit(editKey(info.key, q.id), null)}
          />
        ))}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={copy} disabled={!hasText}><ClipboardCopy className="size-4" strokeWidth={1.75} aria-hidden /> Copy my review</Button>
          <Button type="button" variant="secondary" onClick={downloadMd} disabled={!hasText}><FileText className="size-4" strokeWidth={1.75} aria-hidden /> Download</Button>
        </div>
        <p className="flex items-start gap-1.5 text-[13px] text-ink-600">
          <Lock className="mt-0.5 size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> Only you can see this. &quot;Make it clearer&quot; sends that one answer to our AI (Claude) when you tap it. Nothing else is sent to the AI.
        </p>

        <Link href="/review-pack" className="group flex items-center gap-3 rounded-[20px] bg-accent-ink p-4 text-white transition-shadow hover:shadow-[0_12px_32px_rgba(34,16,74,0.35)]">
          <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent text-accent-ink"><Award className="size-5" strokeWidth={1.75} aria-hidden /></span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold">Full review pack <span className="font-medium text-accent">· Pro, coming soon</span></span>
            <span className="text-[13px] text-white/80">Your whole quarter, with themes, quotes and numbers. See a preview.</span>
          </span>
          <ChevronRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </motion.div>
    </div>
  );
}

function Answer({ question, text, edited, onChange, onReset }: { question: (typeof QUESTIONS)[number]; text: string; edited: boolean; onChange: (t: string) => void; onReset: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const left = Math.max(0, FREE_WEEKLY - useAiUsedThisWeek());
  const [busy, setBusy] = useState(false);
  // The suggestion belongs to the exact text it was made from; any later change drops it.
  const [idea, setIdea] = useState<{ from: string; text: string } | null>(null);
  const id = `review-${question.id}`;
  const empty = !text.trim();

  async function clearer() {
    if (busy) return;
    if (text.length > MAX_ANSWER) return void toast("That answer is a bit long for the AI. Try a shorter one.");
    setBusy(true);
    try {
      const res = await fetch("/api/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: question.title, text }) });
      if (!res.ok) {
        toast(res.status === 429 ? "Lots of fixes in a row. Try again in a little while." : "The AI isn't available right now. Your draft is safe.");
        return;
      }
      const data = (await res.json()) as { text: string; usage: { inputTokens: number; outputTokens: number } };
      aiUsage.record(data.usage.inputTokens, data.usage.outputTokens);
      if (data.text.trim() === text.trim()) toast("Reads well already. Nothing to fix.");
      else setIdea({ from: text, text: data.text });
    } catch {
      toast("Couldn't reach the AI. Your draft is safe.");
    } finally {
      setBusy(false);
    }
  }

  function start(s: string) {
    onChange(`• ${s}`);
    requestAnimationFrame(() => {
      const el = ref.current;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    });
  }

  return (
    <Card className="flex flex-col gap-3">
      <label htmlFor={id} className="text-[17px] font-bold text-ink">{question.title}</label>
      {empty && <p id={`${id}-hint`} className="-mt-2 text-[14px] text-ink-600">{question.empty}</p>}
      <textarea
        ref={ref}
        id={id}
        dir="auto"
        value={text}
        rows={Math.max(2, text.split("\n").length)}
        aria-describedby={empty ? `${id}-hint` : undefined}
        placeholder="Write it in your own words…"
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded-[var(--radius-input)] bg-page px-4 py-3 text-[16px] leading-relaxed text-ink [field-sizing:content] placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-strong"
      />
      {empty && (
        <div role="group" aria-label="Ways to start" className="flex flex-wrap gap-2">
          {question.starters.map((s) => <Chip key={s} onClick={() => start(s)}>{s.trim()}…</Chip>)}
        </div>
      )}
      {(!empty || edited) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {!empty && (left > 0 ? (
            <button type="button" onClick={clearer} aria-disabled={busy} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-chip px-3.5 text-[14px] font-semibold text-accent-strong transition-colors hover:bg-accent/60">
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" strokeWidth={1.75} aria-hidden />}
              {busy ? "Rewriting…" : "Make it clearer"}
            </button>
          ) : (
            <span className="text-[13px] text-ink-600">{FREE_WEEKLY} free AI fixes used this week.</span>
          ))}
          {edited && (
            <button type="button" onClick={onReset} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-[14px] font-semibold text-ink-600 underline-offset-4 hover:text-accent-strong hover:underline">
              <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden /> Back to my wins
            </button>
          )}
          <span className="text-[13px] text-ink-600">{edited ? "Edited by you, saved" : "From your wins"}</span>
        </div>
      )}
      <AnimatePresence initial={false}>
        {idea && idea.from === text && (
          <motion.div key="idea" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
            <div role="status" className="flex flex-col gap-3 rounded-[18px] bg-page p-4">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-accent-strong"><Sparkles className="size-3.5" strokeWidth={2} aria-hidden /> Suggested by AI. Check it still says what you mean.</p>
              <p dir="auto" className="whitespace-pre-wrap text-[16px] leading-relaxed text-ink">{idea.text}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" className="h-10 px-4 text-[15px]" onClick={() => { onChange(idea.text); setIdea(null); track("review_ai_used"); toast("Updated. Your words, only clearer."); }}>Use this</Button>
                <Button type="button" variant="ghost" className="h-10 px-4 text-[15px]" onClick={() => setIdea(null)}>Keep mine</Button>
              </div>
              <p className="text-[13px] leading-snug text-ink-600">
                Written by AI (Claude, by Anthropic). Only this answer was sent. It isn&apos;t stored by us or used to train AI.{" "}
                <Link href="/privacy#ai" className="font-semibold text-accent-strong underline underline-offset-2">How it works</Link>
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
