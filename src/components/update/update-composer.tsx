"use client";

import { track } from "@/lib/analytics";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ClipboardCopy, Lock, Mail, MessageSquare, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { becauseSentence } from "@/lib/polish";
import { defaultPicks, draftText, mailtoFor, MAX_WINS, setUpdatePrefs, subjectFor, useUpdatePrefs, type UpdateFormat } from "@/lib/weekly-update";
import { cheer } from "@/lib/cheer";
import { spring } from "@/lib/motion";
import type { Entry } from "@/lib/types";

/** Pick up to 3 wins and turn them into a short update the person sends themselves. */
export function UpdateComposer({ week, counts, range, topId, onClose }: { week: Entry[]; counts: string[]; range: string; topId?: string; onClose: () => void }) {
  const prefs = useUpdatePrefs();
  const [picked, setPicked] = useState<string[]>(() => defaultPicks(week, topId));
  const [withCounts, setWithCounts] = useState(counts.length > 0);
  const [next, setNext] = useState("");
  const [blockers, setBlockers] = useState("");
  const [edited, setEdited] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const wins = week.filter((e) => picked.includes(e.id)).sort((a, b) => picked.indexOf(a.id) - picked.indexOf(b.id));
  const generated = draftText({ ...prefs, wins, counts: withCounts ? counts : [], next, blockers, range });
  const text = edited ?? generated;
  const subject = subjectFor(range);
  const setPref = (patch: Partial<typeof prefs>) => {
    setEdited(null);
    setUpdatePrefs({ ...prefs, ...patch });
  };

  function toggle(id: string) {
    setEdited(null);
    if (picked.includes(id)) return setPicked(picked.filter((p) => p !== id));
    if (picked.length >= MAX_WINS) return toast(`Pick up to ${MAX_WINS}. Short updates get read.`);
    setPicked([...picked, id]);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      track("update_copied", { format: prefs.format, wins: wins.length, via: "copy" });
      toast(prefs.format === "slack" ? "Copied. Paste it in Slack." : "Copied. Paste it in your email.");
    } catch {
      toast("Couldn't copy. Select the text and copy it instead.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center tablet:items-center tablet:p-6">
      <motion.button aria-label="Close" type="button" onClick={onClose} className="absolute inset-0 bg-accent-ink/30 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wu-title"
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={spring}
        className="relative flex max-h-[92dvh] w-full max-w-[960px] flex-col overflow-hidden rounded-t-[28px] bg-page shadow-[var(--shadow-float)] tablet:rounded-[28px]"
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 tablet:px-7 tablet:pt-6">
          <div>
            <h2 id="wu-title" className="text-[22px] font-bold text-ink">Weekly update</h2>
            <p className="text-[13px] text-ink-600">{range} · for your manager</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-2 text-ink-600 hover:bg-chip"><X className="size-5" aria-hidden /></button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] gap-5 overflow-y-auto px-5 pb-5 tablet:px-7 desktop:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] desktop:gap-7">
          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-2" aria-labelledby="wu-wins">
              <p id="wu-wins" className="text-[13px] font-semibold text-ink-600">Pick up to {MAX_WINS} wins <span className="tabular">({picked.length}/{MAX_WINS})</span></p>
              {week.map((e) => {
                const on = picked.includes(e.id);
                return (
                  <motion.button key={e.id} type="button" role="checkbox" aria-checked={on} whileTap={{ scale: 0.98 }} onClick={() => toggle(e.id)} className={clsx("flex items-start gap-3 rounded-[16px] border-[1.5px] p-3 text-left text-[14px] leading-snug transition-colors", on ? "border-accent-strong bg-accent-soft text-accent-ink" : "border-line text-ink hover:border-accent")}>
                    <span className={clsx("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border-[1.5px]", on ? "border-accent-strong bg-accent-strong text-white" : "border-ink-400")}>{on && <Check className="size-3.5" strokeWidth={3} aria-hidden />}</span>
                    {becauseSentence(e)}
                  </motion.button>
                );
              })}
              {counts.length > 0 && (
                <label className="flex items-center gap-2 pt-1 text-[14px] text-ink">
                  <input type="checkbox" checked={withCounts} onChange={(e) => { setEdited(null); setWithCounts(e.target.checked); }} className="size-4 accent-[var(--color-accent-strong)]" />
                  Add counts: <span className="text-ink-600">{counts.join(", ")}</span>
                </label>
              )}
            </section>

            <div className="flex gap-2" role="radiogroup" aria-label="Where it goes">
              {(["email", "slack"] as UpdateFormat[]).map((f) => (
                <motion.button key={f} type="button" role="radio" aria-checked={prefs.format === f} whileTap={{ scale: 0.96 }} onClick={() => setPref({ format: f })} className={clsx("inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold transition-colors", prefs.format === f ? "bg-accent text-accent-ink" : "bg-chip text-ink-600 hover:bg-accent-soft")}>
                  {f === "email" ? <Mail className="size-4" strokeWidth={1.75} aria-hidden /> : <MessageSquare className="size-4" strokeWidth={1.75} aria-hidden />}
                  {f === "email" ? "Email" : "Slack or Teams"}
                </motion.button>
              ))}
            </div>

            {prefs.format === "email" && (
              <div className="grid grid-cols-2 gap-2">
                <Input label="Manager's first name" value={prefs.manager} onChange={(v) => setPref({ manager: v })} placeholder="Sara" />
                <Input label="Your name" value={prefs.sign} onChange={(v) => setPref({ sign: v })} placeholder="Ali" />
              </div>
            )}
            <Input label="Next week I'm focusing on (optional)" value={next} onChange={(v) => { setEdited(null); setNext(v); }} placeholder="Launching the new intake form" />
            <Input label="Where I could use help (optional)" value={blockers} onChange={(v) => { setEdited(null); setBlockers(v); }} placeholder="Access to the sales dashboard" />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-semibold text-ink-600">Preview</p>
              <button type="button" onClick={() => setEdited(edited === null ? generated : null)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-strong hover:underline">
                <Pencil className="size-3.5" aria-hidden /> {edited === null ? "Edit text" : "Reset to draft"}
              </button>
            </div>
            {prefs.format === "email" && <p className="rounded-[14px] bg-surface px-3 py-2 text-[13px] text-ink"><span className="text-ink-600">Subject:</span> {subject}</p>}
            <AnimatePresence mode="wait" initial={false}>
              {edited === null ? (
                <motion.pre key="pre" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} dir="auto" aria-label="Update preview" className="min-h-[220px] whitespace-pre-wrap rounded-[18px] border-[1.5px] border-accent bg-accent-soft/50 p-4 font-sans text-[14px] leading-relaxed text-ink">{text}</motion.pre>
              ) : (
                <motion.textarea key="ta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} dir="auto" aria-label="Update text" value={edited} onChange={(e) => setEdited(e.target.value)} className="min-h-[260px] rounded-[18px] border-[1.5px] border-accent-strong bg-page p-4 text-[14px] leading-relaxed text-ink focus:outline-none" />
              )}
            </AnimatePresence>
            <div className="sticky bottom-0 -mx-5 flex flex-wrap gap-2 bg-page/95 px-5 pb-1 pt-2 backdrop-blur tablet:-mx-7 tablet:px-7 desktop:static desktop:mx-0 desktop:bg-transparent desktop:p-0">
              <Button type="button" onClick={copy} disabled={!wins.length} className="flex-1">
                <ClipboardCopy className="size-4" strokeWidth={1.75} aria-hidden /> {prefs.format === "slack" ? "Copy for Slack" : "Copy"}
              </Button>
              {prefs.format === "email" && (
                <a href={wins.length ? mailtoFor(subject, text) : undefined} onClick={() => { if (wins.length) { track("update_copied", { format: "email", wins: wins.length, via: "mailto" }); cheer.recapDone(); } }} aria-disabled={!wins.length} className={clsx("inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 font-semibold text-white hover:bg-ink/90", !wins.length && "pointer-events-none opacity-50")}>
                  <Mail className="size-4" strokeWidth={1.75} aria-hidden /> Open in email
                </a>
              )}
            </div>
            <p className="flex items-start gap-1.5 text-[13px] leading-snug text-ink-600">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-accent-strong" strokeWidth={1.75} aria-hidden />
              Because never sends this. You choose what to share. Only the one-line sentences go in, never your proof or quotes.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function Input({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-600">
      {label}
      <input dir="auto" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="h-11 rounded-[14px] bg-surface px-3 text-[15px] font-medium text-ink placeholder:font-normal placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent" />
    </label>
  );
}
