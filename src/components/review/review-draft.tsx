"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Award, ChevronDown, ChevronRight, ClipboardCopy, FileText, Loader2, Lock, Pencil, PenLine, RotateCcw, Sparkles } from "lucide-react";
import clsx from "clsx";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { aiUsage, FREE_WEEKLY, useAiUsedThisWeek } from "@/lib/ai-usage";
import { track } from "@/lib/analytics";
import { cheer } from "@/lib/cheer";
import { useEntries } from "@/lib/entry-store";
import { download } from "@/lib/history";
import { starredIds, within, type Span } from "@/lib/insights";
import { fadeUp, spring } from "@/lib/motion";
import { useRecaps } from "@/lib/recap-store";
import { MAX_ANSWER } from "@/lib/review-ai";
import { buildDraft, draftToText, editKey, QUESTIONS, setReviewEdit, useReviewEdits, type Draft, type QuestionId } from "@/lib/review-draft";

/** What a review covers, its title, and the key its edits are saved under. */
export type ReviewPeriod = { span: Span; title: string; key: string; kind: "week" | "month" | "last_month" | "earlier" };

/**
 * Five review questions, already answered from the person's own wins. Each answer reads as text and opens to edit;
 * the whole draft can be copied or downloaded. Folded behind one line where something else on the page comes first.
 */
export function ReviewDraft({ info, folded = false }: { info: ReviewPeriod; folded?: boolean }) {
  const entries = useEntries();
  const recaps = useRecaps();
  const edits = useReviewEdits();
  const [open, setOpen] = useState(!folded);
  const wins = within(entries, info.span);
  const base = buildDraft(wins, starredIds(recaps));

  const draft = Object.fromEntries(QUESTIONS.map((q) => [q.id, edits[editKey(info.key, q.id)] ?? base[q.id]])) as Draft;
  const hasText = QUESTIONS.some((q) => draft[q.id].trim());
  const hidden = wins.filter((e) => e.confidential).length;
  const title = `My review: ${info.title}`;

  function save(q: QuestionId, text: string) {
    setReviewEdit(editKey(info.key, q), text === base[q] ? null : text);
  }
  function copy() {
    navigator.clipboard.writeText(draftToText(title, draft, "plain")).then(
      () => { track("review_exported", { format: "copy", period: info.kind }); cheer.copied(); },
      () => toast("Couldn't copy. Try again?"),
    );
  }
  function downloadMd() {
    download(`because-review-${info.key}.md`, draftToText(title, draft, "md"), "text/markdown;charset=utf-8");
    track("review_exported", { format: "md", period: info.kind });
    toast("Review downloaded. It's yours to share, or not.");
  }

  return (
    <section aria-label="Your review draft" className="flex flex-col gap-4">
      {folded && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex items-center gap-3 rounded-[20px] bg-surface p-4 text-left text-ink transition-colors hover:bg-accent-soft">
          <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-strong"><PenLine className="size-5" strokeWidth={1.75} aria-hidden /></span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold">Write a longer review</span>
            <span className="text-[15px]">{wins.length ? "Five questions, already answered from your wins." : "Five short questions to answer in your own words."}</span>
          </span>
          <ChevronDown className={clsx("size-5 flex-none transition-transform", open && "rotate-180")} strokeWidth={1.75} aria-hidden />
        </button>
      )}
      {open && <motion.div variants={fadeUp} initial="hidden" animate="show" className="flex flex-col gap-4">
        {hidden > 0 && <p className="text-[15px] text-ink-600">{hidden} confidential {hidden === 1 ? "win is" : "wins are"} not used here.</p>}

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
        <p className="flex items-start gap-1.5 text-[15px] text-ink-600">
          <Lock className="mt-0.5 size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> Private to you. &quot;Make it clearer&quot; sends that one answer to our AI (Claude) when you tap it. Nothing else is sent to the AI.
        </p>

        <Link href="/review-pack" className="group flex items-center gap-3 rounded-[20px] bg-accent-ink p-4 text-white transition-shadow hover:shadow-[0_12px_32px_rgba(34,16,74,0.35)]">
          <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent text-accent-ink"><Award className="size-5" strokeWidth={1.75} aria-hidden /></span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold">Full review pack <span className="font-medium text-accent">· coming soon</span></span>
            <span className="text-[15px] text-white/80">Pick your wins for the quarter or year and preview the pack.</span>
          </span>
          <ChevronRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </motion.div>}
    </section>
  );
}

function Answer({ question, text, edited, onChange, onReset }: { question: (typeof QUESTIONS)[number]; text: string; edited: boolean; onChange: (t: string) => void; onReset: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const left = Math.max(0, FREE_WEEKLY - useAiUsedThisWeek());
  const [open, setOpen] = useState(false);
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

  function focusEnd() {
    requestAnimationFrame(() => {
      const el = ref.current;
      el?.focus();
      el?.setSelectionRange(el.value.length, el.value.length);
    });
  }
  function edit() {
    setOpen(true);
    focusEnd();
  }
  function start(s: string) {
    onChange(`• ${s}`);
    focusEnd();
  }

  if (!open)
    return (
      <Card className="p-0! desktop:p-0!">
        <button type="button" onClick={edit} aria-label={`${empty ? "Answer" : "Edit"}: ${question.title}`} className="flex w-full items-start gap-3 rounded-[var(--radius-card)] p-4 text-left transition-colors hover:bg-accent-soft/60 desktop:p-6">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-[15px] font-semibold text-accent-strong">{question.title}</span>
            <span dir="auto" className={clsx("whitespace-pre-wrap text-[17px] leading-relaxed", empty ? "text-ink-600" : "text-ink")}>{empty ? question.empty : text}</span>
          </span>
          <Pencil className="mt-0.5 size-5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden />
        </button>
      </Card>
    );

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-semibold text-accent-strong">{question.title}</label>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 flex-none rounded-full px-3 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">Done</button>
      </div>
      {empty && <p id={`${id}-hint`} className="-mt-2 text-[15px] text-ink-600">{question.empty}</p>}
      <textarea
        ref={ref}
        id={id}
        dir="auto"
        value={text}
        rows={Math.max(2, text.split("\n").length)}
        aria-describedby={empty ? `${id}-hint` : undefined}
        placeholder="Write it in your own words…"
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded-[var(--radius-input)] bg-page px-4 py-3 text-[17px] leading-relaxed text-ink [field-sizing:content] placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-strong"
      />
      {empty && (
        <div role="group" aria-label="Ways to start" className="flex flex-wrap gap-2">
          {question.starters.map((s) => <Chip key={s} onClick={() => start(s)}>{s.trim()}…</Chip>)}
        </div>
      )}
      {(!empty || edited) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {!empty && (left > 0 ? (
            <button type="button" onClick={clearer} aria-disabled={busy} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-page px-3.5 text-[15px] font-semibold text-accent-strong ring-[1.5px] ring-inset ring-outline transition-colors hover:bg-accent-soft">
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" strokeWidth={1.75} aria-hidden />}
              {busy ? "Rewriting…" : "Make it clearer"}
            </button>
          ) : (
            <span className="text-[15px] text-ink-600">{FREE_WEEKLY} free AI fixes used this week.</span>
          ))}
          {edited && (
            <button type="button" onClick={onReset} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold text-ink-600 underline-offset-4 hover:text-accent-strong hover:underline">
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
              <p dir="auto" className="whitespace-pre-wrap text-[17px] leading-relaxed text-ink">{idea.text}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" className="h-11 px-4 text-[15px]" onClick={() => { onChange(idea.text); setIdea(null); track("review_ai_used"); toast("Updated. Your words, only clearer."); }}>Use this</Button>
                <Button type="button" variant="ghost" className="h-11 px-4 text-[15px]" onClick={() => setIdea(null)}>Keep mine</Button>
              </div>
              <p className="text-[15px] leading-snug text-ink-600">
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
