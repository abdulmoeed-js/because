"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { Camera, ChevronDown, Copy, EyeOff, Hash, Link2, MapPin, Pencil, Quote, Sparkles, Trash2, UserRound, X } from "lucide-react";
import { copyMessage, winMessage } from "@/lib/weekly-update";
import { needsProof } from "@/lib/insights";
import { isVague } from "@/lib/result-helper";
import { QuickProof } from "@/components/proof/quick-proof";
import { ProofEditor } from "@/components/proof/proof-editor";
import { PolishBar } from "@/components/polish/polish-bar";
import { finalizeDraft, hasBadLink, hostOf, type ProofDraft } from "@/lib/proof";
import { proofTypeLabel } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { useRoles } from "@/lib/role-packs";
import { entryStore, freshEntryIds } from "@/lib/entry-store";
import { cheer, deletedToast } from "@/lib/cheer";
import { fadeUp, spring, springSoft } from "@/lib/motion";
import type { Variants } from "motion/react";
import { HourStrip, WhenButton } from "@/components/log/hour-strip";
import { slotDate, workDate, workSlot, workStamp } from "@/lib/work-time";
import { toast } from "sonner";
import type { Entry, EntrySlot } from "@/lib/types";

/** Rows rise in one after another (30 ms apart, capped) on first paint and after filters change. */
const rowIn: Variants = {
  hidden: fadeUp.hidden,
  show: (i: number) => ({ opacity: 1, y: 0, transition: { ...springSoft, delay: Math.min(i, 10) * 0.03 } }),
  exit: fadeUp.exit,
};

const fmtFull = (iso: string) => new Date(iso).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });

export function EntryRow({ entry, onFixResult, index = 0, as = "li", showDay = false, dense = false, askProof = false }: { entry: Entry; onFixResult?: (e: Entry) => void; index?: number; as?: "li" | "div"; /** On in lists that aren't split by day. */ showDay?: boolean; /** One line only, for the compact day. */ dense?: boolean; /** Offer a link or quote right on the row, when the win has no proof yet. */ askProof?: boolean }) {
  const Item = as === "div" ? motion.div : motion.li;
  const [editing, setEditing] = useState(false);
  const [opened, setOpened] = useState(false);
  const refocus = useRef(false); // put focus back on the row when its card closes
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
  // The row offers to add or improve the result, so it doesn't also say that one is missing.
  // One ask per row: when it asks for proof, a missing result is only named, and the open card offers to add it.
  const wantsProof = askProof && needsProof(entry);
  const fixable = !dense && !wantsProof && Boolean(onFixResult) && (needsResult || isVague(entry.result));

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) return;
    const was = workSlot(entry);
    const moved = when.date !== was.date || when.start !== was.start;
    if (moved && slotDate(when) > new Date()) {
      toast("That time hasn't happened yet. Pick a time up to now.");
      return;
    }
    if (hasBadLink(proof)) {
      toast("That doesn't look like a link. Fix it, or remove it.");
      return;
    }
    const addedResult = needsResult && result.trim();
    const hadProof = Boolean(entry.proofs?.length);
    const fin = finalizeDraft(proof, { did, result });
    const ok = entryStore.update(entry.id, { did, result, ...fin, context: fin.context.where || fin.context.seenBy ? fin.context : undefined, ...(moved ? { slot: when } : {}) });
    if (!ok) return;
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
          className="pointer-events-none absolute inset-0 z-10 rounded-[var(--radius-action)] bg-accent"
          initial={{ opacity: 0.55 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeOut", delay: 0.15 }}
        />
      )}
      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.form
            key="edit"
            noValidate
            onSubmit={save}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-4"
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
            <EditWhen entry={entry} value={when} onChange={setWhen} />
            <p className="text-[15px] text-ink-600">Saved {fmtFull(entry.loggedAt)}. The saved time never changes.</p>
            <div className="flex gap-1 max-[350px]:[&_button]:px-3 tablet:gap-2">
              <Button type="button" variant="ghost" className="-ml-4 text-danger" onClick={remove}>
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
            onClose={() => { refocus.current = true; setOpened(false); }}
            onEdit={() => { setWhen(workSlot(entry)); setEditing(true); }}
            onFixResult={onFixResult}
            onDelete={remove}
          />
        ) : (
          <motion.div
            key="view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="group overflow-hidden rounded-[var(--radius-action)] bg-surface transition-[background-color,box-shadow] duration-200 hover:bg-accent-tint/70 hover:shadow-[0_8px_24px_rgba(75,42,156,0.10)]"
          >
            <motion.button
              ref={(el) => {
                if (el && refocus.current) {
                  refocus.current = false;
                  el.focus({ preventScroll: true });
                }
              }}
              type="button"
              onClick={() => setOpened(true)}
              whileTap={{ scale: 0.99 }}
              className={clsx("flex w-full items-start gap-3 rounded-[var(--radius-action)] px-4 text-left -outline-offset-2", dense ? "py-2.5" : "py-3.5")}
              aria-label={`Open: ${entry.did}`}
              aria-expanded={false}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span dir="auto" className={clsx("font-bold leading-snug text-ink", dense ? "truncate text-[15px]" : "line-clamp-2 text-[17px]")}>{entry.did}</span>
                {entry.result && !dense ? <span dir="auto" className="line-clamp-2 text-[15px] leading-snug text-ink-600">So that {entry.result}</span> : null}
                {(showDay || (!entry.result && !fixable)) && (
                  <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-600">
                    {showDay && (
                      <time dateTime={workDate(entry).toISOString()} title={workStamp(entry)}>
                        {workDate(entry).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" })}
                      </time>
                    )}
                    {!entry.result && !fixable && <span className="font-semibold text-accent-strong">{showDay && <span aria-hidden className="mr-1.5 font-normal text-ink-600">·</span>}What changed is missing</span>}
                  </span>
                )}
                {!dense && <ProofSummary entry={entry} />}
                <RoleTag roleId={entry.roleId} />
              </span>
              <ChevronDown className="mt-0.5 size-5 flex-none text-ink-400 transition-transform group-hover:translate-y-0.5" strokeWidth={1.75} aria-hidden />
            </motion.button>
            {fixable && onFixResult && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onFixResult(entry)}
                className="mb-3.5 ml-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-page px-4 text-[15px] font-semibold text-accent-strong ring-[1.5px] ring-inset ring-outline transition-colors hover:bg-accent-soft"
              >
                {needsResult ? "What changed?" : "Make it stronger"}
              </motion.button>
            )}
            {wantsProof && <div className="px-4 pb-3.5"><QuickProof entry={entry} via="board" /></div>}
          </motion.div>
        )}
      </AnimatePresence>
    </Item>
  );
}

/** The proof on a win: the first quote in full words, then a marker for everything else. */
export function ProofSummary({ entry, brief = false }: { entry: Entry; /** Leave out links and quotes already shown in full. */ brief?: boolean }) {
  const items: { key: string; icon: typeof Link2; text: string }[] = [];
  const said = brief ? undefined : entry.proofs?.find((p) => p.kind === "quote" && p.text);
  for (const p of entry.proofs ?? []) {
    if (p === said || (brief && (p.kind === "quote" || p.kind === "link"))) continue;
    if (p.kind === "link" && p.url) items.push({ key: p.id, icon: Link2, text: hostOf(p.url) });
    if (p.kind === "quote") items.push({ key: p.id, icon: Quote, text: p.speakerRole ? `${p.speakerRole} said` : "Quote" });
    if (p.kind === "screenshot") items.push({ key: p.id, icon: Camera, text: "Screenshot" });
    if (p.kind === "count") items.push({ key: p.id, icon: Hash, text: `${p.count}${p.unit ? ` ${p.unit}` : ""}` });
  }
  if (entry.context?.where || entry.context?.seenBy?.length) {
    items.push({ key: "ctx", icon: MapPin, text: [entry.context.where, entry.context.seenBy?.length ? `seen by ${entry.context.seenBy.join(", ").toLowerCase()}` : ""].filter(Boolean).join(" · ") });
  }
  if (entry.confidential) items.push({ key: "conf", icon: EyeOff, text: "Confidential" });
  if (!items.length && !said) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1.5">
      {said && (
        <span className="flex w-full items-start gap-1.5 text-[15px] leading-snug text-accent-ink">
          <Quote className="mt-0.5 size-3.5 flex-none text-accent-strong" strokeWidth={2} aria-hidden />
          <span className="line-clamp-2 min-w-0"><q dir="auto" className="italic">{said.text!.replace(/^["\u201C]+|["\u201D]+$/g, "")}</q>{said.speakerRole && <span className="font-semibold"> · {said.speakerRole}</span>}</span>
        </span>
      )}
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
      className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-page p-4 shadow-[0_0_0_1.5px_var(--color-accent),0_16px_40px_rgba(75,42,156,0.16)] outline-none desktop:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p dir="auto" className="text-[20px] font-bold leading-snug text-ink">{entry.did}</p>
          {!needsResult && (
            <p dir="auto" className="mt-1 text-[17px] leading-snug text-ink-600">So that {entry.result}</p>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="flex size-10 flex-none items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-chip hover:text-ink">
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      {(quotes.length > 0 || links.length > 0) && !entry.confidential && (
        <div className="flex flex-col gap-2">
          {quotes.map((q) => (
            <blockquote key={q.id} dir="auto" className="rounded-2xl bg-accent-soft px-4 py-3 text-[15px] italic text-accent-ink">
              &ldquo;{q.text!.replace(/^["\u201C]+|["\u201D]+$/g, "")}&rdquo;{q.speakerRole && <span className="not-italic text-[13px] font-semibold"> · {q.speakerRole}</span>}
            </blockquote>
          ))}
          {links.map((l) => (
            <a key={l.id} href={/^https?:/i.test(l.url!) ? l.url : `https://${l.url}`} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 rounded-full bg-chip px-3 py-1.5 text-[15px] font-semibold text-accent-strong transition-colors hover:bg-accent-soft">
              <Link2 className="size-4" strokeWidth={1.75} aria-hidden /> {hostOf(l.url!)}
            </a>
          ))}
        </div>
      )}
      <ProofSummary entry={entry} brief />
      <QuickProof entry={entry} via="card" />

      <p className="text-[13px] text-ink-600">
        <span className="font-semibold text-ink">Did it {workStamp(entry)}</span> · Saved {fmtFull(entry.loggedAt)}
        {entry.proofType ? ` · ${proofTypeLabel[entry.proofType]}` : ""}
        {entry.updatedAt ? " · edited" : ""}
      </p>

      <div className="flex flex-wrap gap-2">
        {(needsResult || vague) && onFixResult && (
          <Button type="button" className="h-11 px-4 text-[15px]" onClick={() => onFixResult(entry)}>
            <Sparkles className="size-4" strokeWidth={2} aria-hidden /> {needsResult ? "What changed?" : "Make it stronger"}
          </Button>
        )}
        {!entry.confidential && (
          <Button type="button" variant={needsResult || vague ? "secondary" : "primary"} className="h-11 px-4 text-[15px]" onClick={() => void copyMessage(winMessage(entry), { via: "win", edited: false })}>
            <Copy className="size-4" strokeWidth={1.75} aria-hidden /> Copy message
          </Button>
        )}
        <Button type="button" variant="secondary" className="h-11 px-4 text-[15px]" onClick={onEdit} aria-label={`Edit: ${entry.did}`}>
          <Pencil className="size-4" strokeWidth={1.75} aria-hidden /> Edit
        </Button>
        <Button type="button" variant="ghost" className="ml-auto size-10 px-0! text-danger!" onClick={onDelete} aria-label={`Delete: ${entry.did}`}>
          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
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

/** The time of a saved win: a pill that opens the same strip of hours as the add form. */
function EditWhen({ entry, value, onChange }: { entry: Entry; value: EntrySlot; onChange: (s: EntrySlot) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <WhenButton value={value} open={open} onClick={() => setOpen((v) => !v)} />
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="when" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="-mx-1 overflow-hidden px-1">
            <div className="pt-3">
              <HourStrip value={value} onChange={onChange} opened={workSlot(entry)} editingId={entry.id} idPrefix={`w-${entry.id}`} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
