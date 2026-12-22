"use client";

import { track } from "@/lib/analytics";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Coffee, Moon, Plus } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Suggestions } from "@/components/log/suggestions";
import { EntryRow } from "@/components/log/entry-row";
import { ProofEditor } from "@/components/proof/proof-editor";
import { emptyDraft, finalizeDraft } from "@/lib/proof";
import { entryStore } from "@/lib/entry-store";
import { suggestFor, useRole } from "@/lib/role-packs";
import { toast } from "sonner";
import { cheer } from "@/lib/cheer";
import { workTime } from "@/lib/work-time";
import { kindLabel, toHHMM, type Slot, type SlotKind } from "@/lib/shift-store";
import { hourLabel, setHourMark } from "@/lib/hours-store";
import type { Entry } from "@/lib/types";
import { fadeUp, spring } from "@/lib/motion";

type State = "past" | "now" | "future";

const grid = "grid list-none grid-cols-[52px_minmax(0,1fr)] gap-3 tablet:grid-cols-[64px_minmax(0,1fr)]";

/** One hour. Empty: a slim line. With wins: a card per win. Open: the form to add one. */
export function SlotRow({
  date,
  slot,
  entries,
  state,
  open,
  onToggle,
  onClose,
  onFixResult,
  dense = false,
}: {
  date: string;
  slot: Slot;
  entries: Entry[];
  state: State;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onFixResult: (e: Entry) => void;
  dense?: boolean;
}) {
  const logged = entries.length > 0;
  const hour = hourLabel(slot.index);
  const isNow = state === "now";
  const status = slot.kind === "break" ? "Break" : slot.quiet ? "Nothing to note" : slot.kind ? kindLabel[slot.kind] : "";

  return (
    <motion.li id={`hour-${slot.index}`} variants={fadeUp} initial="hidden" animate="show" transition={spring} className={clsx(grid, "scroll-mt-24")}>
      <span className={clsx("pt-[11px] text-right text-[13px] font-semibold leading-[18px] tabular", logged && (dense ? "pt-3" : "pt-4"), open && !logged && "pt-4", isNow ? "text-accent-strong" : logged ? "text-ink" : "text-ink-600")}>{hour}</span>

      <div className={clsx("flex min-w-0", dense && logged && !open ? "items-start gap-1" : "flex-col gap-2")}>
        {logged && (
          <ul aria-label={`Wins at ${hour}`} className={clsx("flex min-w-0 flex-col", dense ? "flex-1 gap-1" : "gap-2")}>
            <AnimatePresence initial={false}>
              {entries.map((e, i) => (
                <EntryRow key={e.id} index={i} entry={e} onFixResult={onFixResult} showTime={workTime(e) !== hour} dense={dense} />
              ))}
            </AnimatePresence>
          </ul>
        )}
        {open ? (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="rounded-[var(--radius-action)] bg-page shadow-[0_0_0_2px_var(--color-accent),0_12px_32px_rgba(75,42,156,0.12)]">
            <SlotPanel date={date} slot={slot} count={entries.length} onClose={onClose} />
          </motion.div>
        ) : logged && dense ? (
          <button type="button" onClick={onToggle} aria-label={`Add another win at ${hour}`} className="flex size-10 flex-none items-center justify-center rounded-full text-accent-strong/80 transition-colors hover:bg-accent-soft hover:text-accent-strong">
            <Plus className="size-4" strokeWidth={2} aria-hidden />
          </button>
        ) : logged ? (
          <button type="button" onClick={onToggle} className="mb-1 inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-accent-strong transition-colors hover:bg-accent-soft">
            <Plus className="size-4" strokeWidth={2} aria-hidden /> Add another
            <span className="sr-only"> at {hour}</span>
            {status && <span className="font-medium text-ink-600">· {status}</span>}
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={false}
            aria-label={`${hour}. ${status || "Free"}. Add a win`}
            className="group flex h-10 w-full items-center gap-3 rounded-full pr-1 text-left transition-colors hover:bg-accent-soft"
          >
            {isNow ? (
              <span className="flex items-center gap-1.5 rounded-full bg-accent-strong px-2.5 py-1 text-[13px] font-semibold text-white">
                <span className="relative flex size-2" aria-hidden>
                  <span className="absolute inline-flex size-full rounded-full bg-accent opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex size-2 rounded-full bg-accent" />
                </span>
                Now
              </span>
            ) : null}
            {status && (
              <span className="flex items-center gap-1.5 text-[14px] text-ink-600">
                {slot.kind === "break" ? <Coffee className="size-4" strokeWidth={1.75} aria-hidden /> : slot.quiet ? <Moon className="size-4" strokeWidth={1.75} aria-hidden /> : null}
                {status}
              </span>
            )}
            <span aria-hidden className={clsx("h-px flex-1 transition-colors group-hover:bg-transparent", isNow ? "bg-accent-strong/50" : "bg-line")} />
            <span aria-hidden className="hidden text-[13px] font-semibold text-accent-strong group-hover:inline group-focus-visible:inline">Add a win</span>
            <span aria-hidden className={clsx("flex size-8 flex-none items-center justify-center rounded-full", isNow ? "bg-accent text-accent-ink" : "text-accent-strong/80")}>
              <Plus className="size-4" strokeWidth={2} />
            </span>
          </button>
        )}
      </div>
    </motion.li>
  );
}

/** Compact view: a run of free hours as one line. Tap to see them. */
export function GapRow({ from, to, onOpen }: { from: number; to: number; onOpen: () => void }) {
  const n = to - from;
  return (
    <li className={grid}>
      <span className="pt-[11px] text-right text-[13px] font-medium leading-[18px] text-ink-600 tabular">{hourLabel(from)}</span>
      <button type="button" aria-expanded={false} onClick={onOpen} aria-label={`${hourLabel(from)} to ${hourLabel(to)}, ${n} free ${n === 1 ? "hour" : "hours"}. Show`} className="group flex h-10 w-full items-center gap-3 rounded-full pr-2 text-left text-[13px] text-ink-600 transition-colors hover:bg-accent-soft">
        <span className="tabular">{n} free {n === 1 ? "hour" : "hours"}</span>
        <span aria-hidden className="h-px flex-1 bg-line group-hover:bg-transparent" />
        <ChevronDown className="size-4 text-accent-strong/80" strokeWidth={2} aria-hidden />
      </button>
    </li>
  );
}

function SlotPanel({ date, slot, count, onClose }: { date: string; slot: Slot; count: number; onClose: () => void }) {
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

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) {
      didRef.current?.focus();
      return;
    }
    const fin = finalizeDraft(proof, { did, result });
    entryStore.add({ did, result, ...fin, slot: { date, start: toHHMM(slot.start), mins: slot.mins } });
    track("entry_saved", { has_result: Boolean(result.trim()), has_proof: fin.proofs.length > 0, source: "hours" });
    setProof(emptyDraft());
    setProofKey((k) => k + 1);
    setShowProof(false);
    if (slot.quiet) setHourMark(date, slot.index, { quiet: false });
    // Stay open so several things done in the same hour can be logged in a row.
    if (count === 0) cheer.saved(Boolean(result.trim()));
    else toast(`Added. ${count + 1} wins this hour.`);
    setDid("");
    setResult("");
    setFocus("did");
    didRef.current?.focus();
  }

  function setKind(k: SlotKind) {
    setHourMark(date, slot.index, { kind: slot.kind === k ? undefined : k });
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
      <div className="flex flex-col gap-3 p-4">
        {count > 0 && <p className="text-[13px] font-semibold text-accent-strong">Add another win for this hour</p>}
        <Field
          ref={didRef}
          id={`did-${slot.index}`}
          label="I did"
          placeholder="e.g. Ran the team stand-up"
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
          <span className="text-[13px] text-ink-600">This hour was</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Hour type">
            {(Object.keys(kindLabel) as SlotKind[]).map((k) => (
              <Chip key={k} selected={slot.kind === k} onFocus={() => setFocus(null)} onClick={() => setKind(k)}>
                {kindLabel[k]}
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
                setHourMark(date, slot.index, { quiet: true });
                onClose();
              }}
            >
              <Moon className="size-4" strokeWidth={1.75} aria-hidden /> Nothing to note
            </Button>
          )}
          <span className="flex-1" />
          <Button type="button" variant="secondary" className="h-11" onClick={onClose}>Done</Button>
          <Button type="submit" className="h-11">{count > 0 ? "Add to this hour" : "Save to this hour"}</Button>
        </div>
      </div>
    </motion.form>
  );
}
