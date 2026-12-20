"use client";

import { track } from "@/lib/analytics";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lock } from "lucide-react";
import { ProofEditor } from "@/components/proof/proof-editor";
import { emptyDraft, finalizeDraft } from "@/lib/proof";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { EntryRow } from "@/components/log/entry-row";
import { Suggestions } from "@/components/log/suggestions";
import { RolePicker } from "@/components/log/role-picker";
import { Counters } from "@/components/counters/counters";
import { PolishBar } from "@/components/polish/polish-bar";
import { RecapNudge } from "@/components/recap/recap-nudge";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { toast } from "sonner";
import type { Entry } from "@/lib/types";
import { entryStore, startOfWeek, useEntries } from "@/lib/entry-store";
import { suggestFor, useRole } from "@/lib/role-packs";
import { cheer } from "@/lib/cheer";
import { pop, spring } from "@/lib/motion";

export function LogHome() {
  const entries = useEntries();
  const role = useRole();
  const [did, setDid] = useState("");
  const [result, setResult] = useState("");
  const [proof, setProof] = useState(emptyDraft);
  const [focus, setFocus] = useState<"did" | "result" | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [helper, setHelper] = useState<Entry[] | null>(null);
  const didRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLInputElement>(null);

  // Dates are read only once entries exist (client side), so prerendering stays deterministic.
  const weekStart = entries.length ? startOfWeek().toISOString() : "";
  const thisWeek = entries.filter((e) => e.loggedAt >= weekStart);
  const earlier = entries.filter((e) => e.loggedAt < weekStart).slice(0, 10);
  const needsResult = entries.filter((e) => !e.result).length;

  const didSuggestions = focus === "did" ? suggestFor(role.did, did) : [];
  const resultSuggestions = focus === "result" ? suggestFor(role.result, result) : [];

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!did.trim()) {
      didRef.current?.focus();
      return;
    }
    const fin = finalizeDraft(proof);
    const saved = entryStore.add({ did, result, ...fin });
    track("entry_saved", { has_result: Boolean(result.trim()), has_proof: fin.proofs.length > 0, source: "log" });
    if (!result.trim()) toast("Saved. What changed because of it?", { action: { label: "Add result", onClick: () => setHelper([saved]) }, duration: 6000 });
    else if (fin.proofs.length) cheer.proofAdded();
    else cheer.saved(true);
    setDid("");
    setResult("");
    setProof(emptyDraft());
    setFormKey((k) => k + 1);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1200);
    didRef.current?.focus();
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 desktop:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] desktop:gap-12">
      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h1 className="text-[32px] font-bold leading-[38px] tracking-[-0.015em]">Because I…</h1>
          <motion.span key={thisWeek.length} variants={pop} initial="hidden" animate="show" className="rounded-full bg-accent px-3.5 py-2 text-[13px] font-semibold text-accent-ink tabular">
            {thisWeek.length} {thisWeek.length === 1 ? "win" : "wins"} this week
          </motion.span>
        </div>

        <RecapNudge />
        <form onSubmit={save} className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 bg-page! shadow-[0_1px_2px_rgba(14,15,12,0.04),0_12px_32px_rgba(75,42,156,0.10)] transition-shadow focus-within:shadow-[0_0_0_2px_var(--color-accent),0_12px_32px_rgba(75,42,156,0.14)]">
            <Field
              ref={didRef}
              label="I did"
              placeholder="Rebuilt the intake form"
              value={did}
              autoComplete="off"
              enterKeyHint="next"
              onFocus={() => setFocus("did")}
              onChange={(e) => setDid(e.target.value)}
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
              label="So that"
              placeholder="Sales could launch two weeks early"
              value={result}
              autoComplete="off"
              enterKeyHint="done"
              onFocus={() => setFocus("result")}
              onChange={(e) => setResult(e.target.value)}
            />
            <Suggestions label="Ideas for what changed" items={resultSuggestions} onPick={(s) => { setResult(s); track("suggestion_used", { field: "result" }); resultRef.current?.focus(); }} />
            <div onFocus={() => setFocus(null)}>
              <PolishBar key={formKey} did={did} result={result} onApply={(p) => { setDid(p.did); setResult(p.result); }} />
            </div>
            <div className="pt-1" onFocus={() => setFocus(null)}>
              <ProofEditor key={formKey} value={proof} onChange={setProof} did={did} result={result} idPrefix="new" />
            </div>
          </Card>
          <Button type="submit" size="lg" onFocus={() => setFocus(null)} className="relative overflow-hidden">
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
          <p className="-mt-1 flex items-center justify-center gap-1.5 text-[13px] text-ink-600">
            <Lock className="size-3.5 text-accent-strong" strokeWidth={1.75} aria-hidden /> Private to you. Your employer can&apos;t see this. <Link href="/privacy" className="font-semibold text-accent-strong underline-offset-4 hover:underline">How</Link>
          </p>
        </form>
        <RolePicker />
        <div className="pt-2">
          <Counters />
        </div>
      </section>

      <section aria-labelledby="this-week" className="flex min-w-0 flex-col gap-1">
        <div className="flex items-center justify-between desktop:pt-3">
          <h2 id="this-week" className="flex items-center gap-2 text-[15px] font-semibold text-ink"><span className="size-2 rounded-full bg-accent-strong" aria-hidden />This week</h2>
          <AnimatePresence>
            {needsResult > 0 && (
              <motion.button
                type="button"
                key={needsResult}
                variants={pop}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, scale: 0.8 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setHelper(entries.filter((e) => !e.result))}
                className="rounded-full bg-warning-soft px-3 py-1.5 text-xs font-semibold text-warning-ink tabular hover:brightness-95"
              >
                {needsResult} need a result · Fix {needsResult === 1 ? "it" : "them"}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        {entries.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2 rounded-[var(--radius-action)] border-[1.5px] border-dashed border-accent bg-accent-soft/60 p-6 text-center">
            <p className="font-semibold text-accent-ink">Your first win goes here.</p>
            <p className="mt-1 text-sm text-ink-600">Small things count. If it changed something for someone, it&apos;s a result.</p>
          </motion.div>
        ) : (
          <>
            <ul className="flex flex-col">
              <AnimatePresence>
                {thisWeek.map((e, i) => <EntryRow key={e.id} index={i} entry={e} onFixResult={(x) => setHelper([x])} />)}
              </AnimatePresence>
            </ul>
            {thisWeek.length === 0 && <p className="py-3 text-sm text-ink-600">Nothing yet this week. One line is enough.</p>}
            {earlier.length > 0 && (
              <>
                <h2 className="mt-6 flex items-center gap-2 text-[15px] font-semibold text-ink-600"><span className="size-2 rounded-full bg-accent" aria-hidden />Earlier</h2>
                <ul className="flex flex-col">
                  <AnimatePresence>
                    {earlier.map((e, i) => <EntryRow key={e.id} index={i + thisWeek.length} entry={e} onFixResult={(x) => setHelper([x])} />)}
                  </AnimatePresence>
                </ul>
              </>
            )}
          </>
        )}
      </section>
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </div>
  );
}
