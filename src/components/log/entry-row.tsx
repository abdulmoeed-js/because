"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconRing } from "@/components/ui/card";
import { Tag } from "@/components/ui/chip";
import { entryStore } from "@/lib/entry-store";
import { cheer, deletedToast } from "@/lib/cheer";
import { fadeUp, spring } from "@/lib/motion";
import type { Entry } from "@/lib/types";

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en", { weekday: "short" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
const fmtFull = (iso: string) => new Date(iso).toLocaleString("en", { dateStyle: "full", timeStyle: "short" });

export function EntryRow({ entry }: { entry: Entry }) {
  const [editing, setEditing] = useState(false);
  const [did, setDid] = useState(entry.did);
  const [result, setResult] = useState(entry.result);
  const needsResult = !entry.result;

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) return;
    const addedResult = needsResult && result.trim();
    entryStore.update(entry.id, { did, result });
    setEditing(false);
    if (addedResult) cheer.resultAdded();
  }

  function remove() {
    const removed = entryStore.remove(entry.id);
    if (removed) deletedToast(() => entryStore.restore(removed));
  }

  return (
    <motion.li layout variants={fadeUp} initial="hidden" animate="show" exit="exit" transition={spring} className="list-none">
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
              <input autoFocus value={did} onChange={(e) => setDid(e.target.value)} className="bg-transparent text-[17px] font-semibold text-ink focus:outline-none" />
            </label>
            <div className="h-px bg-line" />
            <label className="flex flex-col gap-1 text-[15px] text-ink-600">
              So that
              <input value={result} placeholder="What changed because you did this?" onChange={(e) => setResult(e.target.value)} className="bg-transparent text-[17px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-400 focus:outline-none" />
            </label>
            <p className="text-[13px] text-ink-600">Logged {fmtFull(entry.loggedAt)}. The logged time never changes.</p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" className="text-danger" onClick={remove}>
                <Trash2 className="size-4" strokeWidth={1.75} aria-hidden /> Delete
              </Button>
              <span className="flex-1" />
              <Button type="button" variant="secondary" onClick={() => { setEditing(false); setDid(entry.did); setResult(entry.result); }}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </motion.form>
        ) : (
          <motion.button
            key="view"
            type="button"
            onClick={() => setEditing(true)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            whileTap={{ scale: 0.99 }}
            className="group -mx-2 flex min-h-[68px] w-[calc(100%+16px)] items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-accent-soft/50"
            aria-label={`Edit: ${entry.did}`}
          >
            <IconRing className={needsResult ? "bg-warning-soft text-warning-ink" : undefined}>
              <time dateTime={entry.loggedAt} title={fmtFull(entry.loggedAt)}>{fmtDay(entry.loggedAt)}</time>
            </IconRing>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate font-semibold">{entry.did}</span>
              {needsResult ? (
                <span className="text-sm font-medium text-warning-ink">Needs a result · tap to add</span>
              ) : (
                <span className="truncate text-sm text-ink-600">{entry.result}</span>
              )}
            </span>
            <span className="hidden text-xs text-ink-600 tabular tablet:inline">
              {fmtTime(entry.loggedAt)}
              {entry.updatedAt ? " · edited" : ""}
            </span>
            {entry.proofHints[0] && <Tag>{entry.proofHints[0]}</Tag>}
            <Pencil className="size-4 flex-none opacity-0 transition-opacity text-accent-strong group-hover:opacity-100" strokeWidth={1.75} aria-hidden />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
