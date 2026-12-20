"use client";

import { track } from "@/lib/analytics";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Coffee, Moon, Plus } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Chip, Tag } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Suggestions } from "@/components/log/suggestions";
import { ProofSummary } from "@/components/log/entry-row";
import { ProofEditor } from "@/components/proof/proof-editor";
import { emptyDraft, finalizeDraft } from "@/lib/proof";
import { entryStore } from "@/lib/entry-store";
import { suggestFor, useRole } from "@/lib/role-packs";
import { toast } from "sonner";
import { cheer } from "@/lib/cheer";
import { SLOT_LENGTHS, fmtDuration, fmtMin, kindLabel, toHHMM, updateSlot, type Shift, type Slot, type SlotKind } from "@/lib/shift-store";
import type { Entry } from "@/lib/types";
import { fadeUp, spring } from "@/lib/motion";

type State = "past" | "now" | "future";

export function SlotRow({
  date,
  shift,
  slot,
  entries,
  state,
  open,
  onToggle,
  onLogged,
}: {
  date: string;
  shift: Shift;
  slot: Slot;
  entries: Entry[];
  state: State;
  open: boolean;
  onToggle: () => void;
  onLogged: (slotNowDone: boolean, keepOpen?: boolean) => void;
}) {
  const isBreak = slot.kind === "break";
  const logged = entries.length > 0;
  const range = `${fmtMin(slot.start)} – ${fmtMin(slot.start + slot.mins)}`;

  return (
    <motion.li layout variants={fadeUp} initial="hidden" animate="show" transition={spring} className="grid list-none grid-cols-[64px_minmax(0,1fr)] gap-3 tablet:grid-cols-[88px_minmax(0,1fr)]">
      <div className="flex flex-col items-end pt-4 text-right">
        <span className={clsx("text-[13px] font-semibold tabular", state === "now" ? "text-accent-strong" : "text-ink")}>{fmtMin(slot.start)}</span>
        <span className="text-[13px] text-ink-600 tabular">{fmtDuration(slot.mins)}</span>
      </div>

      <div
        className={clsx(
          "relative min-w-0 rounded-[var(--radius-action)] transition-[background-color,box-shadow,transform] duration-200",
          !open && "hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(75,42,156,0.12)]",
          open && "bg-page shadow-[0_0_0_2px_var(--color-accent),0_12px_32px_rgba(75,42,156,0.12)]",
          !open && isBreak && "bg-surface",
          !open && !isBreak && logged && "bg-accent-soft",
          !open && !isBreak && !logged && slot.quiet && "bg-surface",
          !open && !isBreak && !logged && !slot.quiet && state === "now" && "bg-page shadow-[0_0_0_2px_var(--color-accent-strong)]",
          !open && !isBreak && !logged && !slot.quiet && state === "past" && "border-[1.5px] border-dashed border-accent bg-page/60",
          !open && !isBreak && !logged && !slot.quiet && state === "future" && "bg-canvas",
        )}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-label={`${range}. ${logged ? `${entries.length} logged` : isBreak ? "Break" : slot.quiet ? "Nothing to note" : "Nothing logged"}. Tap to ${open ? "close" : "log"}.`}
          className="flex min-h-[64px] w-full items-center gap-3 rounded-[var(--radius-action)] px-4 py-3 text-left"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            {logged ? (
              <>
                <span className="flex flex-col gap-2">
                  {[...entries].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt)).map((e) => (
                    <motion.span key={e.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="flex min-w-0 gap-2.5">
                      <span className="mt-2 size-1.5 flex-none rounded-full bg-accent-strong" aria-hidden />
                      <span className="flex min-w-0 flex-col">
                        <span className="line-clamp-2 font-semibold">{e.did}</span>
                        {e.result ? <span className="line-clamp-2 text-sm text-ink-600">So that {e.result}</span> : <span className="text-sm font-medium text-warning-ink">Needs a result</span>}
                        <ProofSummary entry={e} />
                      </span>
                    </motion.span>
                  ))}
                </span>
                {!open && <span className="text-[13px] font-semibold text-accent-strong">+ Add another{entries.length > 1 ? <span className="tablet:hidden"> · {entries.length} so far</span> : null}</span>}
              </>
            ) : isBreak ? (
              <span className="flex items-center gap-2 text-ink-600"><Coffee className="size-4" strokeWidth={1.75} aria-hidden /> Break</span>
            ) : slot.quiet ? (
              <span className="flex items-center gap-2 text-ink-600"><Moon className="size-4" strokeWidth={1.75} aria-hidden /> Nothing to note</span>
            ) : state === "now" ? (
              <span className="font-semibold text-accent-strong">What are you working on?</span>
            ) : state === "past" ? (
              <span className="text-ink-600">What did you get done?</span>
            ) : (
              <span className="text-ink-400">Later</span>
            )}
          </span>
          <span className="flex flex-none flex-col items-end gap-1.5 self-start pt-0.5">
            {slot.kind && slot.kind !== "break" && <Tag>{kindLabel[slot.kind]}</Tag>}
            {entries.length > 1 && <Tag className="hidden bg-accent! tabular tablet:inline">{entries.length} entries</Tag>}
          </span>
          {state === "now" && (
            <span className="flex items-center gap-1.5 rounded-full bg-accent-strong px-2.5 py-1 text-[13px] font-semibold text-white">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-accent" />
              </span>
              Now
            </span>
          )}
          {!open && !isBreak && (
            <span className={clsx("flex size-8 flex-none items-center justify-center rounded-full", logged ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent-strong")}>
              <Plus className="size-4" strokeWidth={2} aria-hidden />
            </span>
          )}
        </button>

        <AnimatePresence initial={false}>
          {open && <SlotPanel date={date} shift={shift} slot={slot} count={entries.length} wasDone={logged || Boolean(slot.quiet)} onLogged={onLogged} onClose={onToggle} />}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}

function SlotPanel({ date, shift, slot, count, wasDone, onLogged, onClose }: { date: string; shift: Shift; slot: Slot; count: number; wasDone: boolean; onLogged: (slotNowDone: boolean, keepOpen?: boolean) => void; onClose: () => void }) {
  const role = useRole();
  const [did, setDid] = useState("");
  const [result, setResult] = useState("");
  const [focus, setFocus] = useState<"did" | "result" | null>("did");
  const didRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [proof, setProof] = useState(emptyDraft);
  const [showProof, setShowProof] = useState(false);
  const [proofKey, setProofKey] = useState(0);
  const lengths = SLOT_LENGTHS.includes(slot.mins) ? SLOT_LENGTHS : [...SLOT_LENGTHS, slot.mins].sort((a, b) => a - b);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) {
      didRef.current?.focus();
      return;
    }
    const fin = finalizeDraft(proof);
    entryStore.add({ did, result, ...fin, slot: { date, start: toHHMM(slot.start), mins: slot.mins } });
    track("entry_saved", { has_result: Boolean(result.trim()), has_proof: fin.proofs.length > 0, source: "hours" });
    setProof(emptyDraft());
    setProofKey((k) => k + 1);
    setShowProof(false);
    if (slot.quiet) updateSlot(date, shift, slot.index, { quiet: false });
    // Stay open so several things done in the same hour can be logged in a row.
    if (count === 0) cheer.saved(Boolean(result.trim()));
    else toast(`Added. ${count + 1} things this hour.`);
    setDid("");
    setResult("");
    setFocus("did");
    didRef.current?.focus();
    onLogged(!wasDone && count === 0, true);
  }

  function setKind(k: SlotKind) {
    updateSlot(date, shift, slot.index, { kind: slot.kind === k ? undefined : k });
  }

  return (
    <motion.form
      onSubmit={save}
      onAnimationComplete={(def) => {
        if (typeof def === "object" && def && "height" in def) formRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }}
      ref={formRef}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={spring}
      className="overflow-hidden"
    >
      <div className="flex flex-col gap-3 px-4 pb-4">
        <div className="h-px bg-line" />
        {count > 0 && <p className="text-[13px] font-semibold text-accent-strong">Add another thing you did this hour</p>}
        <Field
          ref={didRef}
          id={`did-${slot.index}`}
          label="I did"
          placeholder="Ran the team stand-up"
          autoFocus
          autoComplete="off"
          enterKeyHint="next"
          value={did}
          onFocus={() => setFocus("did")}
          onChange={(e) => setDid(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              resultRef.current?.focus();
            }
          }}
        />
        <Suggestions label="Ideas for what you did" items={focus === "did" ? suggestFor(role.did, did) : []} onPick={(s) => { setDid(s); didRef.current?.focus(); }} />
        <Field
          ref={resultRef}
          id={`result-${slot.index}`}
          label="So that"
          placeholder="Optional, you can add it later"
          autoComplete="off"
          enterKeyHint="done"
          value={result}
          onFocus={() => setFocus("result")}
          onChange={(e) => setResult(e.target.value)}
        />
        <Suggestions label="Ideas for what changed" items={focus === "result" ? suggestFor(role.result, result) : []} onPick={(s) => { setResult(s); resultRef.current?.focus(); }} />

        {showProof ? (
          <div onFocus={() => setFocus(null)}>
            <ProofEditor key={proofKey} value={proof} onChange={setProof} did={did} result={result} idPrefix={`s${slot.index}`} />
          </div>
        ) : (
          <button type="button" onClick={() => setShowProof(true)} className="self-start text-[13px] font-semibold text-accent-strong">
            + Add proof or context
          </button>
        )}
        <div className="flex flex-col gap-2 pt-1">
          <span className="text-[13px] text-ink-600">This slot was</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Slot type">
            {(Object.keys(kindLabel) as SlotKind[]).map((k) => (
              <Chip key={k} selected={slot.kind === k} onFocus={() => setFocus(null)} onClick={() => setKind(k)}>
                {kindLabel[k]}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] text-ink-600">Slot length (later slots move to fit)</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Slot length">
            {lengths.map((m) => (
              <Chip key={m} selected={slot.mins === m} onFocus={() => setFocus(null)} onClick={() => updateSlot(date, shift, slot.index, { mins: m })}>
                {fmtDuration(m)}
              </Chip>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {!slot.quiet && count === 0 && (
            <Button
              type="button"
              variant="ghost"
              className="h-11 px-3 text-sm"
              onClick={() => {
                updateSlot(date, shift, slot.index, { quiet: true });
                onLogged(!wasDone);
              }}
            >
              <Moon className="size-4" strokeWidth={1.75} aria-hidden /> Nothing to note
            </Button>
          )}
          <span className="flex-1" />
          <Button type="button" variant="secondary" className="h-11" onClick={onClose}>Done</Button>
          <Button type="submit" className="h-11">{count > 0 ? "Add to this slot" : "Save to this slot"}</Button>
        </div>
      </div>
    </motion.form>
  );
}
