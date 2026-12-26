"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ClipboardCopy, RotateCcw } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { spring } from "@/lib/motion";
import { setReviewEdit, useReviewEdits } from "@/lib/review-draft";
import { copyMessage, messageEditKey, messageSpan, MESSAGE_SPANS, periodMessage, shareable, type MessageSpan } from "@/lib/weekly-update";
import type { Entry } from "@/lib/types";

/** Recent wins as a message, ready to paste. Pick how far back it goes, tap the text to change it, copy. */
export function MessageEditor({ entries, today, topId, dark = false, children }: { entries: Entry[]; today: Date; topId?: string; /** On the purple card, where the main button is dark. */ dark?: boolean; /** One more quiet action. */ children?: ReactNode }) {
  const [span, setSpan] = useState<MessageSpan>("week");
  const key = messageEditKey(span, today);
  const edit = useReviewEdits()[key];
  const { wins, from } = messageSpan(entries, span, today);
  const base = periodMessage(shareable(wins, topId), from, today);
  const edited = edit != null;
  const text = edit ?? base;
  const hidden = wins.filter((e) => e.confidential).length;
  const open = Boolean(base) || edited;
  const ghost = clsx("px-3!", dark && "text-accent-ink! hover:bg-accent-soft/60");

  return (
    <div className="relative flex flex-col gap-3">
      <Segmented label="How far back" options={MESSAGE_SPANS} value={span} onChange={setSpan} />
      {open ? (
        <textarea
          key={key}
          dir="auto"
          aria-label="Your message. You can edit it."
          value={text}
          rows={Math.max(4, text.split("\n").length)}
          onChange={(e) => setReviewEdit(key, e.target.value === base ? null : e.target.value)}
          className="w-full resize-none rounded-[18px] bg-page p-4 text-[16px] leading-relaxed text-ink [field-sizing:content] focus:outline-none focus:ring-2 focus:ring-accent-strong"
        />
      ) : (
        <p className="py-2 text-[15px]">{hidden ? "These wins are confidential, so there is no message to share." : "No wins here yet."}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {open && (
          <Button type="button" variant={dark ? "dark" : "primary"} onClick={() => void copyMessage(text, { via: span, edited })} disabled={!text.trim()}>
            <ClipboardCopy className="size-4" strokeWidth={1.75} aria-hidden /> Copy message
          </Button>
        )}
        {edited && (
          <Button type="button" variant="ghost" className={ghost} onClick={() => setReviewEdit(key, null)}>
            <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden /> Undo edits
          </Button>
        )}
        {children}
      </div>
      {base && !edited && hidden > 0 && <p className="text-[14px]">{hidden} confidential {hidden === 1 ? "win" : "wins"} left out</p>}
    </div>
  );
}

/** The same message before the week is reviewed, folded behind one line. */
export function MessageRow({ entries, today }: { entries: Entry[]; today: Date }) {
  const [open, setOpen] = useState(false);
  if (!MESSAGE_SPANS.some((s) => shareable(messageSpan(entries, s.id, today).wins).length)) return null;
  return (
    <section aria-label="Your message" className="rounded-[20px] bg-surface">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-3 rounded-[20px] p-4 text-left">
        <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-strong"><ClipboardCopy className="size-5" strokeWidth={1.75} aria-hidden /></span>
        <span className="flex-1 text-[15px] font-semibold text-ink">Need to send an update now?</span>
        <ChevronDown className={clsx("size-5 flex-none text-ink-600 transition-transform", open && "rotate-180")} strokeWidth={1.75} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={spring} className="overflow-hidden">
            <div className="px-4 pb-4 pt-1"><MessageEditor entries={entries} today={today} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
