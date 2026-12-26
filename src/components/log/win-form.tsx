"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Clock, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { track } from "@/lib/analytics";
import { ProofEditor } from "@/components/proof/proof-editor";
import { PolishBar } from "@/components/polish/polish-bar";
import { Suggestions } from "@/components/log/suggestions";
import { RolePicker } from "@/components/log/role-picker";
import { SplitBar } from "@/components/log/split-bar";
import { WhenFields } from "@/components/log/when-fields";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { splitWins } from "@/lib/split";
import { emptyDraft, finalizeDraft, isUrl, newProof } from "@/lib/proof";
import { entryStore } from "@/lib/entry-store";
import { setHourMark, useHourMarks } from "@/lib/hours-store";
import { kindLabel, type SlotKind } from "@/lib/shift-store";
import { suggestFor, useRole } from "@/lib/role-packs";
import { cheer } from "@/lib/cheer";
import { spring } from "@/lib/motion";
import { slotAt, slotDate, slotTime } from "@/lib/work-time";
import { dayKey } from "@/lib/days";
import { keptDraft } from "@/lib/win-form";
import type { Entry, EntrySlot } from "@/lib/types";

/** "Today, 9:00 AM" or "Mon 21, 9:00 AM". */
function whenLabel(s: EntrySlot) {
  const d = slotDate(s);
  const day = s.date === dayKey(new Date()) ? "Today" : `${d.toLocaleDateString("en", { weekday: "short" })} ${d.getDate()}`;
  return `${day}, ${slotTime(s)}`;
}

const fold = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: spring };
const tool = "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[15px] font-semibold transition-colors";

/**
 * The short form behind every "add a win". Only "I did" is needed; "So that", proof and the time are optional.
 * Enter in "I did" moves on, Enter in "So that" saves.
 */
export function WinForm({ id, slot, onDone, onNeedsResult }: { id: string; /** The hour it was opened from. */ slot?: EntrySlot; onDone: () => void; onNeedsResult: (e: Entry[]) => void }) {
  const role = useRole();
  const [did, setDid] = useState(() => keptDraft.get()?.did ?? "");
  const [result, setResult] = useState(() => keptDraft.get()?.result ?? "");
  const [proof, setProof] = useState(() => keptDraft.get()?.proof ?? emptyDraft());
  const [focus, setFocus] = useState<"did" | "result" | null>("did");
  const [showProof, setShowProof] = useState(false);
  const [when, setWhen] = useState<EntrySlot | null>(slot ?? null); // null: now
  const [showWhen, setShowWhen] = useState(false);
  const [keepOne, setKeepOne] = useState("");
  const didRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLInputElement>(null);

  // Closing the form by accident keeps what was typed for the next time it opens.
  useEffect(() => {
    keptDraft.set(did.trim() || result.trim() || proof.proofs.length ? { did, result, proof } : null);
  }, [did, result, proof]);

  const proofCount = proof.proofs.length + (proof.context.where || proof.context.seenBy?.length ? 1 : 0);
  const parts = did && did !== keepOne ? splitWins(did) : [];
  const didSuggestions = focus === "did" && parts.length < 2 ? suggestFor(role.did, did) : [];
  const resultSuggestions = focus === "result" ? suggestFor(role.result, result) : [];

  function done() {
    if (slot) setHourMark(slot.date, Number(slot.start.slice(0, 2)), { quiet: false });
    keptDraft.set(null);
    onDone();
  }

  /** The hour it was opened from is always fine; a time typed in has to be in the past. */
  function timeOk() {
    if (!when || when === slot || slotDate(when) <= new Date()) return true;
    toast("That time hasn't happened yet. Pick a time up to now.");
    return false;
  }

  /** A pasted web address is proof, not a sentence, so it goes there by itself. */
  function pasteLink(text: string) {
    const url = text.trim();
    if (!/^https?:\/\/\S+$/i.test(url) || !isUrl(url) || proof.confidential) return false;
    if (!proof.proofs.some((p) => p.url === url)) {
      setProof({ ...proof, proofs: [...proof.proofs, { ...newProof("link"), url }] });
      track("proof_added", { kind: "link", via: "paste" });
    }
    setShowProof(true);
    toast("Link added as proof. Now say what you did.");
    return true;
  }

  function addMany(picked: string[]) {
    if (!timeOk()) return;
    const saved = picked.map((d) => entryStore.add({ did: d, result: "", proofHints: [], ...(when ? { slot: when } : {}) }));
    track("entry_saved", { has_result: false, has_proof: false, source: "split", count: saved.length });
    toast(`${saved.length} wins added. What changed because of them?`, { action: { label: "Say what changed", onClick: () => onNeedsResult(saved) }, duration: 7000 });
    done();
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) {
      didRef.current?.focus();
      toast("Write what you did first. One line is enough.");
      return;
    }
    if (!timeOk()) return;
    const fin = finalizeDraft(proof, { did, result });
    const saved = entryStore.add({ did, result, ...fin, ...(when ? { slot: when } : {}) });
    track("entry_saved", { has_result: Boolean(result.trim()), has_proof: fin.proofs.length > 0, source: slot ? "hours" : "log" });
    if (!result.trim()) toast("Saved. What changed because of it?", { action: { label: "Say what changed", onClick: () => onNeedsResult([saved]) }, duration: 6000 });
    else if (fin.proofs.length) cheer.proofAdded();
    else cheer.saved(true);
    done();
  }

  return (
    <form id={id} onSubmit={save} className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-[var(--radius-action)] bg-page p-4 shadow-[0_0_0_1.5px_var(--color-line)] transition-shadow focus-within:shadow-[0_0_0_2px_var(--color-accent)]">
        <Field
          ref={didRef}
          id={`${id}-did`}
          data-autofocus
          label="I did"
          placeholder="e.g. Rebuilt the intake form"
          value={did}
          autoComplete="off"
          enterKeyHint="next"
          onFocus={() => setFocus("did")}
          onChange={(e) => setDid(e.target.value)}
          onPaste={(e) => {
            // Inputs drop line breaks, so keep pasted lists apart with "; ".
            const text = e.clipboardData.getData("text");
            if (pasteLink(text)) return e.preventDefault();
            if (/\n/.test(text) && splitWins(text).length > 1) {
              e.preventDefault();
              setDid(splitWins(text).join("; "));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              resultRef.current?.focus();
            }
          }}
        />
        <Suggestions label="Ideas for what you did" items={didSuggestions} onPick={(s) => { setDid(s); track("suggestion_used", { field: "did" }); didRef.current?.focus(); }} />
        <div className="h-px bg-line" />
        <Field
          ref={resultRef}
          id={`${id}-result`}
          label="So that (optional)"
          placeholder="e.g. Sales could launch two weeks early"
          value={result}
          autoComplete="off"
          enterKeyHint="done"
          onFocus={() => setFocus("result")}
          onPaste={(e) => pasteLink(e.clipboardData.getData("text")) && e.preventDefault()}
          onChange={(e) => setResult(e.target.value)}
        />
        <Suggestions label="Ideas for what changed" items={resultSuggestions} onPick={(s) => { setResult(s); track("suggestion_used", { field: "result" }); resultRef.current?.focus(); }} />
      </div>
      <AnimatePresence initial={false}>
        {parts.length > 1 && <SplitBar key={parts.join("|")} parts={parts} onAdd={addMany} onKeep={() => setKeepOne(did)} />}
      </AnimatePresence>

      <PolishBar did={did} result={result} onApply={(p) => { setDid(p.did); setResult(p.result); }}>
        <motion.button type="button" aria-expanded={showProof} onClick={() => setShowProof((v) => !v)} whileTap={{ scale: 0.95 }} className={clsx(tool, showProof || proofCount ? "bg-accent text-accent-ink" : "bg-chip text-ink hover:bg-accent-soft")}>
          <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden />
          {proofCount ? `Proof · ${proofCount}` : "Add proof"}
          <ChevronDown className={clsx("size-4 transition-transform", showProof && "rotate-180")} strokeWidth={2} aria-hidden />
        </motion.button>
        <motion.button
          type="button"
          aria-expanded={showWhen}
          onClick={() => {
            if (!when) setWhen(slotAt(new Date()));
            setShowWhen((v) => !v);
          }}
          whileTap={{ scale: 0.95 }}
          className={clsx(tool, when ? "bg-accent text-accent-ink" : "bg-chip text-ink hover:bg-accent-soft")}
        >
          <Clock className="size-4" strokeWidth={1.75} aria-hidden />
          {when ? whenLabel(when) : "Just now"}
          <ChevronDown className={clsx("size-4 transition-transform", showWhen && "rotate-180")} strokeWidth={2} aria-hidden />
        </motion.button>
        <RolePicker />
      </PolishBar>
      <AnimatePresence initial={false}>
        {showWhen && when && (
          <motion.div key="when" {...fold} className="-mx-1 overflow-hidden px-1 pb-1">
            <WhenFields value={when} onChange={setWhen} idPrefix={`${id}-when`} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {showProof && (
          <motion.div key="proof" {...fold} className="-mx-1 overflow-hidden px-1">
            <ProofEditor value={proof} onChange={setProof} did={did} result={result} idPrefix={id} />
          </motion.div>
        )}
      </AnimatePresence>
      {slot && <HourType slot={slot} onDone={onDone} />}
      <p className="flex items-center gap-1.5 text-[15px] text-ink-600">
        <Lock className="size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> Private. Never shared with your employer.{" "}
        <Link href="/privacy" className="-my-3 inline-flex min-h-11 items-center px-1 font-semibold text-accent-strong underline-offset-4 hover:underline">How</Link>
      </p>
    </form>
  );
}

/** From an hour in the hourly view: say what the hour was when there is no win to add. */
function HourType({ slot, onDone }: { slot: EntrySlot; onDone: () => void }) {
  const hour = Number(slot.start.slice(0, 2));
  const mark = useHourMarks()[slot.date]?.[hour] ?? {};
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex min-h-11 w-fit items-center gap-1 text-[15px] font-semibold text-accent-strong">
        No win to add? Mark this hour
        <ChevronDown className={clsx("size-4 transition-transform", open && "rotate-180")} strokeWidth={2} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="kinds" {...fold} role="group" aria-label="This hour was" className="-m-1 flex flex-wrap gap-2 overflow-hidden p-1">
            {(Object.keys(kindLabel) as SlotKind[]).map((k) => (
              <Chip key={k} selected={mark.kind === k} onClick={() => { setHourMark(slot.date, hour, { kind: mark.kind === k ? undefined : k }); onDone(); }}>{kindLabel[k]}</Chip>
            ))}
            <Chip selected={Boolean(mark.quiet)} onClick={() => { setHourMark(slot.date, hour, { quiet: !mark.quiet }); onDone(); }}>Nothing to note</Chip>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
