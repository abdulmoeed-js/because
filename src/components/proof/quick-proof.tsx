"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link2, Quote } from "lucide-react";
import { SecretsNote } from "@/components/proof/secrets-note";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { track } from "@/lib/analytics";
import { cheer } from "@/lib/cheer";
import { entryStore } from "@/lib/entry-store";
import { spring } from "@/lib/motion";
import { finalizeDraft, isUrl, newProof, speakerRoles, withScheme } from "@/lib/proof";
import type { Entry, Proof } from "@/lib/types";

const inputCls = "w-full rounded-[var(--radius-input)] bg-page px-3 py-2.5 text-[17px] text-ink placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-strong";

/** Add a link or a quote to a saved win without opening the full editor. Not offered on confidential wins. */
export function QuickProof({ entry, via }: { entry: Entry; via: "card" | "recap" | "board" }) {
  const [kind, setKind] = useState<"link" | "quote" | null>(null);
  const [text, setText] = useState("");
  const [who, setWho] = useState<string>();
  const [bad, setBad] = useState(false);
  if (entry.confidential) return null;

  function open(k: "link" | "quote") {
    setKind(kind === k ? null : k);
    setText("");
    setWho(undefined);
    setBad(false);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!kind || !text.trim()) return;
    const url = withScheme(text);
    if (kind === "link" && !isUrl(url)) return setBad(true);
    const proof: Proof = { ...newProof(kind), ...(kind === "link" ? { url } : { text: text.trim(), speakerRole: who }) };
    const { proofs, proofType, proofHints } = finalizeDraft({ proofs: [...(entry.proofs ?? []), proof], context: entry.context ?? {}, confidential: false, proofType: entry.proofType }, entry);
    if (!entryStore.update(entry.id, { proofs, proofType, proofHints })) return;
    track("proof_added", { kind, via });
    cheer.proofAdded();
    setKind(null);
  }

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Add proof" className="flex flex-wrap items-center gap-2">
        <Chip selected={kind === "link"} aria-expanded={kind === "link"} onClick={() => open("link")}><Link2 className="size-4" strokeWidth={1.75} aria-hidden /> Add a link</Chip>
        <Chip selected={kind === "quote"} aria-expanded={kind === "quote"} onClick={() => open("quote")}><Quote className="size-4" strokeWidth={1.75} aria-hidden /> Add a quote</Chip>
      </div>
      <AnimatePresence initial={false} mode="wait">
        {kind && (
          <motion.form key={kind} onSubmit={save} noValidate initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
            <div className="flex flex-col gap-3 rounded-[var(--radius-action)] bg-surface p-3">
              <SecretsNote />
              {kind === "link" ? (
                <input autoFocus type="url" inputMode="url" aria-label="Link" aria-invalid={bad || undefined} placeholder="Paste a link to the message, doc or ticket" value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} className={inputCls} />
              ) : (
                <textarea autoFocus rows={2} dir="auto" aria-label="What they said" placeholder={"\u201CThis saved us a week.\u201D"} value={text} onChange={(e) => setText(e.target.value)} className={`${inputCls} resize-none`} />
              )}
              {bad && <p role="alert" className="text-[15px] text-danger-ink">That doesn&apos;t look like a link. Try pasting the full address.</p>}
              {kind === "quote" && (
                <div role="group" aria-label="Who said it" className="flex flex-wrap items-center gap-2">
                  <span className="w-full text-[15px] text-ink-600">Who said it? Role only, never a name.</span>
                  {speakerRoles.map((r) => <Chip key={r} selected={who === r} onClick={() => setWho(who === r ? undefined : r)}>{r}</Chip>)}
                </div>
              )}
              <div className="flex gap-2">
                <Button type="submit" className="h-11 px-4 text-[15px]" disabled={!text.trim()}>Save {kind}</Button>
                <Button type="button" variant="ghost" className="h-11 px-4 text-[15px]" onClick={() => setKind(null)}>Cancel</Button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
