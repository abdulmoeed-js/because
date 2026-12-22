"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, ChevronDown, Clock, Lock, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { track } from "@/lib/analytics";
import { ProofEditor } from "@/components/proof/proof-editor";
import { PolishBar } from "@/components/polish/polish-bar";
import { Suggestions } from "@/components/log/suggestions";
import { RolePicker } from "@/components/log/role-picker";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { NEW_ENTRY_EVENT } from "@/components/shell/app-shell";
import { SplitBar } from "@/components/today/split-bar";
import { splitWins } from "@/lib/split";
import { emptyDraft, finalizeDraft, isUrl, newProof } from "@/lib/proof";
import { entryStore } from "@/lib/entry-store";
import { suggestFor, useRole } from "@/lib/role-packs";
import { cheer } from "@/lib/cheer";
import { pop, spring } from "@/lib/motion";
import { WhenFields } from "@/components/log/when-fields";
import { useWide } from "@/lib/use-media";
import { slotAt, slotDate, slotTime } from "@/lib/work-time";
import { dayKey } from "@/lib/days";
import type { Entry, EntrySlot } from "@/lib/types";

/** "Today, 9:00 AM" or "Mon 21, 9:00 AM". */
function whenLabel(s: EntrySlot) {
  const d = slotDate(s);
  const day = s.date === dayKey(new Date()) ? "Today" : `${d.toLocaleDateString("en", { weekday: "short" })} ${d.getDate()}`;
  return `${day}, ${slotTime(s)}`;
}

/**
 * One-line quick capture. Shows only "I did" until you start; then opens "So that",
 * Fix my English, proof and role ideas. Enter in "I did" moves on; the button saves.
 */
export function Composer({ onNeedsResult }: { onNeedsResult: (e: Entry[]) => void }) {
  const role = useRole();
  const [did, setDid] = useState("");
  const [result, setResult] = useState("");
  const [proof, setProof] = useState(emptyDraft);
  const [focus, setFocus] = useState<"did" | "result" | null>(null);
  const [showProof, setShowProof] = useState(false);
  const [when, setWhen] = useState<EntrySlot | null>(null); // null: now
  const [justSaved, setJustSaved] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [keepOne, setKeepOne] = useState("");
  const didRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLFormElement>(null);
  const wide = useWide();

  const expanded = Boolean(did.trim() || result) || proof.proofs.length > 0 || showProof;
  const proofCount = proof.proofs.length + (proof.context.where || proof.context.seenBy?.length ? 1 : 0);

  // "New" in the dock (or N) focuses this box from anywhere.
  useEffect(() => {
    const go = () => {
      boxRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      didRef.current?.focus({ preventScroll: true });
    };
    if (window.location.hash === "#new") {
      history.replaceState(null, "", window.location.pathname);
      go();
    }
    window.addEventListener(NEW_ENTRY_EVENT, go);
    return () => window.removeEventListener(NEW_ENTRY_EVENT, go);
  }, []);

  const parts = did && did !== keepOne ? splitWins(did) : [];

  function reset() {
    setDid("");
    setResult("");
    setProof(emptyDraft());
    setShowProof(false);
    setWhen(null);
    setFormKey((k) => k + 1);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1200);
    didRef.current?.focus();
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
    const saved = picked.map((d) => entryStore.add({ did: d, result: "", proofHints: [], ...(when ? { slot: when } : {}) }));
    track("entry_saved", { has_result: false, has_proof: false, source: "split", count: saved.length });
    toast(`${saved.length} wins added. What changed because of them?`, { action: { label: "Add results", onClick: () => onNeedsResult(saved) }, duration: 7000 });
    reset();
  }

  const didSuggestions = focus === "did" ? suggestFor(role.did, did) : [];
  const resultSuggestions = focus === "result" ? suggestFor(role.result, result) : [];

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!did.trim()) {
      didRef.current?.focus();
      return;
    }
    if (when && slotDate(when) > new Date()) {
      toast("That time hasn't happened yet. Pick a time up to now.");
      return;
    }
    const fin = finalizeDraft(proof, { did, result });
    const saved = entryStore.add({ did, result, ...fin, ...(when ? { slot: when } : {}) });
    track("entry_saved", { has_result: Boolean(result.trim()), has_proof: fin.proofs.length > 0, source: "log" });
    if (!result.trim()) toast("Saved. What changed because of it?", { action: { label: "Add result", onClick: () => onNeedsResult([saved]) }, duration: 6000 });
    else if (fin.proofs.length) cheer.proofAdded();
    else cheer.saved(true);
    reset();
  }

  return (
    <form
      id="new"
      ref={boxRef}
      onSubmit={save}
      className={clsx(
        "flex flex-col gap-3 rounded-[var(--radius-card)] bg-page p-4 shadow-[0_1px_2px_rgba(14,15,12,0.04),0_12px_32px_rgba(75,42,156,0.10)] transition-shadow duration-300 hover:shadow-[0_1px_2px_rgba(14,15,12,0.05),0_16px_40px_rgba(75,42,156,0.16)] focus-within:shadow-[0_0_0_2px_var(--color-accent),0_12px_32px_rgba(75,42,156,0.14)] desktop:p-5",
      )}
    >
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-accent-strong">
        <Plus className="size-4" strokeWidth={2.25} aria-hidden /> Add a win
      </h2>
      <div className="flex items-end gap-3">
        <div className="grid min-w-0 flex-1 gap-3 desktop:grid-cols-2 desktop:gap-6">
          <div className="min-w-0">
          <Field
            ref={didRef}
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
          </div>
          {wide && (
            <div className="min-w-0 border-l border-line pl-6">
              <Field
                ref={resultRef}
                label="So that"
                placeholder="e.g. Sales could launch two weeks early"
                value={result}
                autoComplete="off"
                enterKeyHint="done"
                onFocus={() => setFocus("result")}
              onPaste={(e) => pasteLink(e.clipboardData.getData("text")) && e.preventDefault()}
                onChange={(e) => setResult(e.target.value)}
              />
            </div>
          )}
        </div>
        <AnimatePresence initial={false}>
          {!expanded && (
            <motion.button
              key="quick"
              type="submit"
              aria-label="Add to my record"
              variants={pop}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, scale: 0.6 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.9 }}
              className="flex size-11 flex-none items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_6px_16px_rgba(75,42,156,0.25)]"
            >
              {justSaved ? <Check className="size-5" strokeWidth={2.25} aria-hidden /> : <ArrowUp className="size-5" strokeWidth={2.25} aria-hidden />}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence initial={false}>
        {parts.length > 1 && <SplitBar key={parts.join("|")} parts={parts} onAdd={addMany} onKeep={() => setKeepOne(did)} />}
      </AnimatePresence>
      <Suggestions label="Ideas for what you did" items={parts.length > 1 ? [] : didSuggestions} onPick={(s) => { setDid(s); track("suggestion_used", { field: "did" }); didRef.current?.focus(); }} />

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="more"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={spring}
            className="-mx-1 flex flex-col gap-3 overflow-hidden px-1"
          >
            {!wide && <div className="h-px bg-line" />}
            {!wide && (
            <Field
              ref={resultRef}
              label="So that"
              placeholder="e.g. Sales could launch two weeks early"
              value={result}
              autoComplete="off"
              enterKeyHint="done"
              onFocus={() => setFocus("result")}
              onPaste={(e) => pasteLink(e.clipboardData.getData("text")) && e.preventDefault()}
              onChange={(e) => setResult(e.target.value)}
            />
            )}
            <Suggestions label="Ideas for what changed" items={resultSuggestions} onPick={(s) => { setResult(s); track("suggestion_used", { field: "result" }); resultRef.current?.focus(); }} />
            <div onFocus={() => setFocus(null)} className="flex flex-col gap-3">
              <PolishBar key={formKey} did={did} result={result} onApply={(p) => { setDid(p.did); setResult(p.result); }}>
                <motion.button
                  type="button"
                  aria-expanded={showProof}
                  onClick={() => setShowProof((v) => !v)}
                  whileTap={{ scale: 0.95 }}
                  className={clsx(
                    "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors",
                    showProof || proofCount ? "bg-accent text-accent-ink" : "bg-chip text-ink hover:bg-accent-soft",
                  )}
                >
                  <ShieldCheck className="size-4" strokeWidth={1.75} aria-hidden />
                  {proofCount ? `Proof · ${proofCount}` : "Add a link or quote"}
                  <ChevronDown className={clsx("size-4 transition-transform", showProof && "rotate-180")} strokeWidth={2} aria-hidden />
                </motion.button>
                <motion.button
                  type="button"
                  aria-expanded={Boolean(when)}
                  onClick={() => setWhen((w) => (w ? null : slotAt(new Date())))}
                  whileTap={{ scale: 0.95 }}
                  className={clsx(
                    "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors",
                    when ? "bg-accent text-accent-ink" : "bg-chip text-ink hover:bg-accent-soft",
                  )}
                >
                  <Clock className="size-4" strokeWidth={1.75} aria-hidden />
                  {when ? whenLabel(when) : "Just now"}
                  <ChevronDown className={clsx("size-4 transition-transform", when && "rotate-180")} strokeWidth={2} aria-hidden />
                </motion.button>
                <RolePicker />
              </PolishBar>
              <AnimatePresence initial={false}>
                {when && (
                  <motion.div key="when" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="-mx-1 overflow-hidden px-1 pb-1">
                    <WhenFields value={when} onChange={setWhen} idPrefix="new-when" />
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence initial={false}>
                {showProof && (
                  <motion.div key="proof" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
                    <ProofEditor key={formKey} value={proof} onChange={setProof} did={did} result={result} idPrefix="new" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <Button type="submit" onFocus={() => setFocus(null)} className="relative overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                {justSaved ? (
                  <motion.span key="ok" variants={pop} initial="hidden" animate="show" exit={{ opacity: 0 }} className="flex items-center gap-2">
                    <Check className="size-5" strokeWidth={2} aria-hidden /> Saved
                  </motion.span>
                ) : (
                  <motion.span key="save" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
                    Add to my record
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-[13px] text-ink-600">
              <Lock className="size-3.5 text-accent-strong" strokeWidth={1.75} aria-hidden /> Private to you. Your employer can&apos;t see this.{" "}
              <Link href="/privacy" className="font-semibold text-accent-strong underline-offset-4 hover:underline">How</Link>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
}
