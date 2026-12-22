"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, Copy, EyeOff, Hash, Link2, MapPin, Pencil, Quote, Sparkles, Trash2, UserRound, X } from "lucide-react";
import { becauseSentence } from "@/lib/polish";
import { isVague } from "@/lib/result-helper";
import { ProofEditor } from "@/components/proof/proof-editor";
import { PolishBar } from "@/components/polish/polish-bar";
import { finalizeDraft, hostOf, type ProofDraft } from "@/lib/proof";
import { proofTypeLabel } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/chip";
import { useRoles } from "@/lib/role-packs";
import { entryStore, freshEntryIds } from "@/lib/entry-store";
import { cheer, deletedToast } from "@/lib/cheer";
import { fadeUp, spring, springSoft } from "@/lib/motion";
import type { Variants } from "motion/react";
import { WhenFields } from "@/components/log/when-fields";
import { slotDate, workDate, workSlot, workStamp, workTime } from "@/lib/work-time";
import { toast } from "sonner";
import type { Entry, EntrySlot } from "@/lib/types";

/** Rows rise in one after another (30 ms apart, capped) on first paint and after filters change. */
const rowIn: Variants = {
  hidden: fadeUp.hidden,
  show: (i: number) => ({ opacity: 1, y: 0, transition: { ...springSoft, delay: Math.min(i, 10) * 0.03 } }),
  exit: fadeUp.exit,
};

const fmtFull = (iso: string) => new Date(iso).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });

export function EntryRow({ entry, onFixResult, index = 0, as = "li" }: { entry: Entry; onFixResult?: (e: Entry) => void; index?: number; as?: "li" | "div" }) {
  const Item = as === "div" ? motion.div : motion.li;
  const [editing, setEditing] = useState(false);
  const [opened, setOpened] = useState(false);
  // A row added just now flashes purple once, so you can see where it landed.
  const [fresh] = useState(() => freshEntryIds.has(entry.id));
  useEffect(() => {
    freshEntryIds.delete(entry.id);
  }, [entry.id]);
  const [did, setDid] = useState(entry.did);
  const [result, setResult] = useState(entry.result);
  const draftOf = (): ProofDraft => ({ proofs: entry.proofs ?? [], context: entry.context ?? {}, confidential: Boolean(entry.confidential), proofType: entry.proofType });
  const [proof, setProof] = useState<ProofDraft>(draftOf);
  const [when, setWhen] = useState<EntrySlot>(() => workSlot(entry));
  const needsResult = !entry.result;

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) return;
    const was = workSlot(entry);
    const moved = when.date !== was.date || when.start !== was.start;
    if (moved && slotDate(when) > new Date()) {
      toast("That time hasn't happened yet. Pick a time up to now.");
      return;
    }
    const addedResult = needsResult && result.trim();
    const hadProof = Boolean(entry.proofs?.length);
    const fin = finalizeDraft(proof, { did, result });
    entryStore.update(entry.id, { did, result, ...fin, context: fin.context.where || fin.context.seenBy ? fin.context : undefined, ...(moved ? { slot: when } : {}) });
    if (!hadProof && fin.proofs.length && !addedResult) cheer.proofAdded();
    setEditing(false);
    setOpened(true);
    if (addedResult) cheer.resultAdded();
  }

  function remove() {
    const removed = entryStore.remove(entry.id);
    if (removed) deletedToast(() => entryStore.restore(removed));
  }

  return (
    <Item
      layout
      variants={rowIn}
      custom={index}
      initial="hidden"
      animate="show"
      exit="exit"
      transition={spring}
      className="relative list-none"
    >
      {fresh && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute -inset-x-2 inset-y-0 rounded-2xl bg-accent"
          initial={{ opacity: 0.55 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeOut", delay: 0.15 }}
        />
      )}
      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.form
            key="edit"
            onSubmit={save}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="my-2 flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-4"
          >
            <label className="flex flex-col gap-1 text-[15px] text-ink-600">
              I did
              <input autoFocus dir="auto" value={did} onChange={(e) => setDid(e.target.value)} className="bg-transparent text-[17px] font-semibold text-ink focus:outline-none" />
            </label>
            <div className="h-px bg-line" />
            <label className="flex flex-col gap-1 text-[15px] text-ink-600">
              So that
              <input dir="auto" value={result} placeholder="What changed because you did this?" onChange={(e) => setResult(e.target.value)} className="bg-transparent text-[17px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-400 focus:outline-none" />
            </label>
            <PolishBar did={did} result={result} onApply={(p) => { setDid(p.did); setResult(p.result); }} />
            <div className="h-px bg-line" />
            <ProofEditor value={proof} onChange={setProof} did={did} result={result} idPrefix={`e-${entry.id}`} />
            <WhenFields value={when} onChange={setWhen} idPrefix={`w-${entry.id}`} />
            <p className="text-[13px] text-ink-600">Logged {fmtFull(entry.loggedAt)}. The logged time never changes.</p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" className="text-danger" onClick={remove}>
                <Trash2 className="size-4" strokeWidth={1.75} aria-hidden /> Delete
              </Button>
              <span className="flex-1" />
              <Button type="button" variant="secondary" onClick={() => { setEditing(false); setOpened(true); setDid(entry.did); setResult(entry.result); setWhen(workSlot(entry)); setProof(draftOf()); }}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </motion.form>
        ) : opened ? (
          <EntryCard
            key="card"
            entry={entry}
            onClose={() => setOpened(false)}
            onEdit={() => { setWhen(workSlot(entry)); setEditing(true); }}
            onFixResult={onFixResult}
            onDelete={remove}
          />
        ) : (
          <motion.button
            key="view"
            type="button"
            onClick={() => setOpened(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            whileHover={{ x: 2 }}
            whileTap={{ scale: 0.99 }}
            className="group relative -mx-2 flex min-h-[56px] w-[calc(100%+16px)] items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-accent-soft/50"
            aria-label={`Open: ${entry.did}`}
            aria-expanded={false}
          >
            <span aria-hidden className="absolute -left-1 top-1/2 h-8 w-1 -translate-y-1/2 scale-y-0 rounded-full bg-accent-strong transition-transform duration-200 group-hover:scale-y-100" />
            <span
              aria-hidden
              className={`mt-1.5 size-2.5 flex-none self-start rounded-full transition-transform duration-200 group-hover:scale-125 ${needsResult ? "bg-warning-ink/70 ring-4 ring-warning-soft" : "bg-accent-strong ring-4 ring-accent-soft"}`}
            />
            <span className="grid min-w-0 flex-1 grid-cols-1 gap-x-6 gap-y-0.5 desktop:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <span className="line-clamp-2 font-semibold">{entry.did}</span>
              {needsResult ? (
                <span className="text-sm font-medium text-accent-strong desktop:text-[15px]">Needs a result</span>
              ) : (
                <span className="line-clamp-2 text-sm text-ink-600 desktop:text-[15px]">So that {entry.result}</span>
              )}
              <span className="desktop:col-span-2"><ProofSummary entry={entry} /></span>
            </span>
            <span className="flex flex-none flex-col items-end gap-1 self-start desktop:w-40">
              <time dateTime={workDate(entry).toISOString()} title={workStamp(entry)} className="text-[13px] text-ink-600 tabular">
                {workTime(entry)}
                {entry.updatedAt ? <span className="hidden tablet:inline"> · edited</span> : null}
              </time>
              {entry.proofType ? <Tag className="hidden tablet:inline">{proofTypeLabel[entry.proofType]}</Tag> : null}
              <RoleTag roleId={entry.roleId} />
            </span>
            <Pencil className="size-4 flex-none opacity-0 transition-opacity text-accent-strong group-hover:opacity-100" strokeWidth={1.75} aria-hidden />
          </motion.button>
        )}
      </AnimatePresence>
      {!editing && !opened && onFixResult && (needsResult || isVague(entry.result)) && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => onFixResult(entry)}
          className="mb-2 ml-6 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-[13px] font-semibold text-accent-ink"
        >
          <Sparkles className="size-3.5" strokeWidth={2} aria-hidden /> {needsResult ? "Add a result in 3 taps" : "Make it stronger"}
        </motion.button>
      )}
    </Item>
  );
}

/** Small row of proof markers under an entry. */
export function ProofSummary({ entry }: { entry: Entry }) {
  const items: { key: string; icon: typeof Link2; text: string }[] = [];
  for (const p of entry.proofs ?? []) {
    if (p.kind === "link" && p.url) items.push({ key: p.id, icon: Link2, text: hostOf(p.url) });
    if (p.kind === "quote") items.push({ key: p.id, icon: Quote, text: p.speakerRole ? `${p.speakerRole} said` : "Quote" });
    if (p.kind === "screenshot") items.push({ key: p.id, icon: Camera, text: "Screenshot" });
    if (p.kind === "count") items.push({ key: p.id, icon: Hash, text: `${p.count}${p.unit ? ` ${p.unit}` : ""}` });
  }
  if (entry.context?.where || entry.context?.seenBy?.length) {
    items.push({ key: "ctx", icon: MapPin, text: [entry.context.where, entry.context.seenBy?.length ? `seen by ${entry.context.seenBy.join(", ").toLowerCase()}` : ""].filter(Boolean).join(" · ") });
  }
  if (entry.confidential) items.push({ key: "conf", icon: EyeOff, text: "Confidential" });
  if (!items.length) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {items.map(({ key, icon: Icon, text }) => (
        <span key={key} className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-accent-soft px-2 py-0.5 text-[13px] font-medium text-accent-ink">
          <Icon className="size-3 flex-none" strokeWidth={2} aria-hidden /> <span className="truncate">{text}</span>
        </span>
      ))}
    </span>
  );
}

/**
 * Open-in-place card: the full win, its proof and quick actions, right where the row was.
 * Esc or Close folds it back into a row.
 */
function EntryCard({
  entry,
  onClose,
  onEdit,
  onFixResult,
  onDelete,
}: {
  entry: Entry;
  onClose: () => void;
  onEdit: () => void;
  onFixResult?: (e: Entry) => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const needsResult = !entry.result;
  const vague = !needsResult && isVague(entry.result);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  const quotes = (entry.proofs ?? []).filter((p) => p.kind === "quote" && p.text);
  const links = (entry.proofs ?? []).filter((p) => p.kind === "link" && p.url);

  function copy() {
    navigator.clipboard?.writeText(becauseSentence(entry)).then(cheer.copied, () => {});
  }

  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-label={`Win: ${entry.did}`}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      initial={{ opacity: 0, scale: 0.97, y: -4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={spring}
      className="-mx-2 my-2 flex flex-col gap-3 rounded-[var(--radius-card)] bg-page p-4 shadow-[0_0_0_1.5px_var(--color-accent),0_16px_40px_rgba(75,42,156,0.16)] outline-none desktop:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-accent-strong">Because I…</p>
          <p className="mt-0.5 text-[19px] font-bold leading-snug text-ink">{entry.did}</p>
          {needsResult ? (
            <p className="mt-1 text-[15px] font-medium text-accent-strong">Needs a result</p>
          ) : (
            <p className="mt-1 text-[16px] leading-snug text-ink-600">so that <span className="font-semibold text-ink">{entry.result}</span></p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="flex size-10 flex-none items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-chip hover:text-ink">
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      {(quotes.length > 0 || links.length > 0) && !entry.confidential && (
        <div className="flex flex-col gap-2">
          {quotes.map((q) => (
            <blockquote key={q.id} className="rounded-2xl bg-accent-soft px-4 py-3 text-[15px] italic text-accent-ink">
              &ldquo;{q.text}&rdquo;{q.speakerRole && <span className="not-italic text-[13px] font-semibold"> · {q.speakerRole}</span>}
            </blockquote>
          ))}
          {links.map((l) => (
            <a key={l.id} href={/^https?:/i.test(l.url!) ? l.url : `https://${l.url}`} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 rounded-full bg-chip px-3 py-1.5 text-[14px] font-semibold text-accent-strong transition-colors hover:bg-accent-soft">
              <Link2 className="size-4" strokeWidth={1.75} aria-hidden /> {hostOf(l.url!)}
            </a>
          ))}
        </div>
      )}
      <ProofSummary entry={entry} />

      <p className="text-[13px] text-ink-600">
        <span className="font-semibold text-ink">Did it {workStamp(entry)}</span> · Logged {fmtFull(entry.loggedAt)}
        {entry.proofType ? ` · ${proofTypeLabel[entry.proofType]}` : ""}
        {entry.updatedAt ? " · edited" : ""}
      </p>

      <div className="flex flex-wrap gap-2">
        {(needsResult || vague) && onFixResult && (
          <Button type="button" className="h-10 px-4 text-[15px]" onClick={() => onFixResult(entry)}>
            <Sparkles className="size-4" strokeWidth={2} aria-hidden /> {needsResult ? "Add a result" : "Make it stronger"}
          </Button>
        )}
        <Button type="button" variant="secondary" className="h-10 px-4 text-[15px]" onClick={onEdit} aria-label={`Edit: ${entry.did}`}>
          <Pencil className="size-4" strokeWidth={1.75} aria-hidden /> Edit
        </Button>
        <Button type="button" variant="secondary" className="h-10 px-4 text-[15px]" onClick={copy}>
          <Copy className="size-4" strokeWidth={1.75} aria-hidden /> Copy sentence
        </Button>
        <span className="flex-1" />
        <Button type="button" variant="ghost" className="h-10 px-3 text-[15px] text-danger" onClick={onDelete}>
          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden /> Delete
        </Button>
      </div>
    </motion.div>
  );
}

/** Which of your roles a win belongs to. Shown only once you have more than one role. */
function RoleTag({ roleId }: { roleId?: string }) {
  const roles = useRoles();
  if (roles.profiles.length < 2) return null;
  const p = roles.profiles.find((x) => x.id === (roleId ?? "main")) ?? roles.profiles[0];
  return (
    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-accent-soft px-2 py-0.5 text-[13px] font-semibold text-accent-strong">
      <UserRound className="size-3.5 flex-none" strokeWidth={2} aria-hidden />
      <span className="truncate">{p.name}</span>
    </span>
  );
}
