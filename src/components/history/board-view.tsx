"use client";

import { workDate } from "@/lib/work-time";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import clsx from "clsx";
import { toast } from "sonner";
import { entryStore } from "@/lib/entry-store";
import { proofTypeHint, proofTypeLabel, type Entry, type ProofType } from "@/lib/types";
import { spring } from "@/lib/motion";

type Col = ProofType | "none";
const cols: Col[] = ["none", "how_often", "prevented", "decision", "their_words", "reached"];
const colLabel = (c: Col) => (c === "none" ? "No type yet" : proofTypeLabel[c]);

/**
 * Board by proof type, like a kanban. Drag a card to another column (or use its menu) to
 * change what kind of proof it is.
 */
export function BoardView({ entries, onOpen }: { entries: Entry[]; onOpen: (e: Entry) => void }) {
  const [over, setOver] = useState<Col | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const byCol = (c: Col) => entries.filter((e) => (e.proofType ?? "none") === c);

  function move(id: string, c: Col) {
    const e = entries.find((x) => x.id === id);
    if (!e || (e.proofType ?? "none") === c) return;
    entryStore.update(id, { proofType: c === "none" ? undefined : c });
    toast(c === "none" ? "Type cleared." : `Moved to ${proofTypeLabel[c]}.`);
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] tablet:mx-0 tablet:px-0">
      <div className="grid auto-cols-[minmax(240px,1fr)] grid-flow-col gap-3">
        {cols.map((c, ci) => {
          const items = byCol(c);
          return (
            <motion.section
              key={c}
              aria-label={colLabel(c)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { ...spring, delay: ci * 0.04 } }}
              onDragOver={(ev) => {
                ev.preventDefault();
                setOver(c);
              }}
              onDragLeave={() => setOver((o) => (o === c ? null : o))}
              onDrop={(ev) => {
                ev.preventDefault();
                setOver(null);
                setDragging(null);
                move(ev.dataTransfer.getData("text/plain"), c);
              }}
              className={clsx(
                "flex min-h-[220px] flex-col gap-2 rounded-[20px] p-2.5 transition-colors",
                over === c ? "bg-accent-soft shadow-[0_0_0_2px_var(--color-accent-strong)]" : c === "none" ? "bg-chip" : "bg-surface",
              )}
            >
              <header className="flex items-center justify-between gap-2 px-1.5 pt-1" title={c === "none" ? "Pick a type to show what kind of proof this is" : proofTypeHint[c]}>
                <h3 className="text-[15px] font-semibold text-ink">{colLabel(c)}</h3>
                <motion.span key={items.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={spring} className="rounded-full bg-page px-2 text-[13px] font-bold text-ink-600 tabular">{items.length}</motion.span>
              </header>
              <ul className="flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {items.map((e) => (
                    <motion.li key={e.id} layout layoutId={`card-${e.id}`} transition={spring} className="list-none">
                      <div
                        draggable
                        onDragStart={(ev) => {
                          ev.dataTransfer.setData("text/plain", e.id);
                          ev.dataTransfer.effectAllowed = "move";
                          setDragging(e.id);
                        }}
                        onDragEnd={() => setDragging(null)}
                        className={clsx(
                          "group flex cursor-grab flex-col gap-1.5 rounded-2xl bg-page p-3 shadow-[0_1px_2px_rgba(14,15,12,0.05)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(75,42,156,0.14)] active:cursor-grabbing",
                          dragging === e.id && "rotate-2 scale-[0.98] opacity-50",
                        )}
                      >
                        <button type="button" onClick={() => onOpen(e)} className="text-left">
                          <span className="line-clamp-3 text-[15px] font-semibold leading-snug text-ink">{e.did}</span>
                          {e.result ? (
                            <span className="mt-1 line-clamp-2 block text-[13px] text-ink-600">So that {e.result}</span>
                          ) : (
                            <span className="mt-1 block text-[13px] font-medium text-accent-strong">What changed is missing</span>
                          )}
                        </button>
                        <div className="flex items-center justify-between gap-2">
                          <time dateTime={workDate(e).toISOString()} className="text-[13px] text-ink-600 tabular">{workDate(e).toLocaleDateString("en", { month: "short", day: "numeric" })}</time>
                          <select
                            value={e.proofType ?? "none"}
                            onChange={(ev) => move(e.id, ev.target.value as Col)}
                            aria-label={`Proof type for ${e.did}`}
                            className="max-w-[130px] cursor-pointer rounded-full bg-chip px-2 py-1 text-[13px] font-semibold text-ink-600 transition-colors hover:bg-accent-soft focus:outline-none focus:ring-2 focus:ring-accent"
                          >
                            {cols.map((x) => <option key={x} value={x}>{colLabel(x)}</option>)}
                          </select>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              {items.length === 0 && <p className="px-1.5 text-[13px] text-ink-600">Drop a win here.</p>}
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}
