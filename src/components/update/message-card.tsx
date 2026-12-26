"use client";

import { useState } from "react";
import { ClipboardCopy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { setReviewEdit, useReviewEdits } from "@/lib/review-draft";
import { copyMessage, messageEditKey, messageSpan, MESSAGE_SPANS, periodMessage, shareable, type MessageSpan } from "@/lib/weekly-update";
import type { Entry } from "@/lib/types";

/** Recent wins as a message for a manager, ready to paste. Pick how far back it goes, tap the text to change it, copy. */
export function MessageCard({ entries, today, topId }: { entries: Entry[]; today: Date; topId?: string }) {
  const [span, setSpan] = useState<MessageSpan>("week");
  const key = messageEditKey(span, today);
  const edit = useReviewEdits()[key];
  const { wins, from } = messageSpan(entries, span, today);
  const base = periodMessage(shareable(wins, topId), from, today);
  const edited = edit != null;
  const text = edit ?? base;
  const hidden = wins.filter((e) => e.confidential).length;
  const open = Boolean(base) || edited;

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-[17px] font-bold text-ink">A message for your manager</h2>
      <Segmented label="How far back" options={MESSAGE_SPANS} value={span} onChange={setSpan} />
      {open ? (
        <textarea
          key={key}
          dir="auto"
          aria-label="Your message. You can edit it."
          value={text}
          rows={Math.max(4, text.split("\n").length)}
          onChange={(e) => setReviewEdit(key, e.target.value === base ? null : e.target.value)}
          className="w-full resize-none rounded-[18px] bg-page p-4 text-[17px] leading-relaxed text-ink [field-sizing:content] focus:outline-none focus:ring-2 focus:ring-accent-strong"
        />
      ) : (
        <p className="py-2 text-[15px]">{hidden ? "These wins are confidential, so there is no message to share." : "No wins here yet."}</p>
      )}
      {open && (
        <p className="text-[15px] text-ink-600">Tap the text to change it.{!edited && hidden > 0 && ` ${hidden} confidential ${hidden === 1 ? "win is" : "wins are"} left out.`}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {open && (
          <Button type="button" onClick={() => void copyMessage(text, { via: span, edited })} disabled={!text.trim()}>
            <ClipboardCopy className="size-4" strokeWidth={1.75} aria-hidden /> Copy message
          </Button>
        )}
        {edited && (
          <Button type="button" variant="ghost" className="px-3!" onClick={() => setReviewEdit(key, null)}>
            <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden /> Undo edits
          </Button>
        )}
      </div>
    </Card>
  );
}

