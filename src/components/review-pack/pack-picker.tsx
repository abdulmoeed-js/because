"use client";

import { useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "motion/react";
import { ArrowDown, ArrowRight, ArrowUp, Check, Ellipsis, EyeOff, GripVertical, ListChecks, X } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Popsheet } from "@/components/ui/popsheet";
import { backedUp } from "@/lib/insights";
import { spring } from "@/lib/motion";
import { becauseSentence } from "@/lib/polish";
import type { Entry } from "@/lib/types";
import { workDate } from "@/lib/work-time";

/** Long lists get a search box in the sheet. */
const SEARCH_FROM = 12;
const iconBtn = "flex size-11 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-chip hover:text-ink aria-disabled:opacity-30";
const day = (e: Entry) => workDate(e).toLocaleDateString("en", { month: "short", day: "numeric" });

/** Step 1: the wins in the pack, in order. Drag, or use the menu on a win, to move one. Add or remove any in the sheet. */
export function PackPicker({ wins, all, edited, onChange, onNext }: { wins: Entry[]; all: Entry[]; edited: boolean; onChange: (ids: string[] | null) => void; onNext: () => void }) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState(""); // read out after a move
  const ids = wins.map((e) => e.id);
  const hidden = all.filter((e) => e.confidential && !ids.includes(e.id)).length;

  function move(i: number, by: -1 | 1) {
    const to = i + by;
    if (to < 0 || to >= ids.length) return;
    const next = [...ids];
    [next[i], next[to]] = [next[to], next[i]];
    onChange(next);
    setSaid(`Moved to ${to + 1} of ${ids.length}`);
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-bold">{edited ? "Your picks" : "We picked your best wins"}</h2>
        {edited && <button type="button" onClick={() => onChange(null)} className="min-h-11 rounded-full px-2 text-[15px] font-semibold text-accent-strong underline-offset-4 hover:underline">Start again</button>}
      </div>
      <p className="text-[15px] text-ink-600">Put the strongest first.{hidden > 0 && ` ${hidden} confidential ${hidden === 1 ? "win is" : "wins are"} left out.`}</p>
      <p aria-live="polite" className="sr-only">{said}</p>
      {wins.length > 0 ? (
        <Reorder.Group axis="y" values={ids} onReorder={onChange} className="flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {wins.map((e, i) => <Row key={e.id} entry={e} at={i} last={i === wins.length - 1} onMove={(by) => move(i, by)} onRemove={() => onChange(ids.filter((id) => id !== e.id))} />)}
          </AnimatePresence>
        </Reorder.Group>
      ) : (
        <p className="rounded-[18px] bg-page p-3.5 text-[15px] text-ink-600">No wins picked yet. {all.some((e) => !e.result) && "A win that says what changed makes the strongest start."}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={onNext} disabled={!wins.length}>See preview <ArrowRight className="size-4" strokeWidth={2} aria-hidden /></Button>
        <Button type="button" variant="secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}><ListChecks className="size-4" strokeWidth={1.75} aria-hidden /> Add or remove</Button>
      </div>
      <PickSheet open={open} onClose={() => setOpen(false)} all={all} ids={ids} onChange={onChange} />
    </Card>
  );
}

function Row({ entry, at, last, onMove, onRemove }: { entry: Entry; at: number; last: boolean; onMove: (by: -1 | 1) => void; onRemove: () => void }) {
  const drag = useDragControls();
  const [menu, setMenu] = useState(false);
  const step = "inline-flex min-h-11 items-center gap-1.5 rounded-full bg-page px-4 text-[15px] font-semibold text-ink ring-[1.5px] ring-inset ring-outline transition-colors hover:bg-accent-soft aria-disabled:opacity-40";
  return (
    <Reorder.Item value={entry.id} dragListener={false} dragControls={drag} transition={spring} exit={{ opacity: 0, scale: 0.96 }} whileDrag={{ scale: 1.02, boxShadow: "0 16px 40px rgba(75,42,156,0.22)" }} className="relative flex items-start gap-1 rounded-[18px] bg-page py-2 pl-1 pr-2">
      <span aria-hidden onPointerDown={(e) => drag.start(e)} className="flex h-10 w-8 flex-none cursor-grab touch-none items-center justify-center text-ink-400 active:cursor-grabbing"><GripVertical className="size-5" strokeWidth={1.75} /></span>
      <div className="flex min-w-0 flex-1 flex-col tablet:flex-row tablet:items-center tablet:gap-3">
        <p dir="auto" className="min-w-0 flex-1 py-1.5 text-[15px] font-semibold leading-snug text-ink">{becauseSentence(entry)}</p>
        <div className="flex flex-none items-center">
          <Meta entry={entry} className="flex-1 tablet:mr-2" />
          <button type="button" aria-label={`Move: ${entry.did}`} aria-expanded={menu} onClick={() => setMenu((v) => !v)} className={iconBtn}><Ellipsis className="size-5" strokeWidth={2} aria-hidden /></button>
          <button type="button" aria-label={`Remove: ${entry.did}`} onClick={onRemove} className={iconBtn}><X className="size-4" strokeWidth={2} aria-hidden /></button>
        </div>
        {menu && (
          <div role="group" aria-label="Move this win" className="flex flex-wrap gap-2 pb-1 pt-1 tablet:py-0">
            <button type="button" aria-disabled={at === 0} onClick={() => onMove(-1)} className={step}><ArrowUp className="size-4" strokeWidth={2} aria-hidden /> Move up</button>
            <button type="button" aria-disabled={last} onClick={() => onMove(1)} className={step}><ArrowDown className="size-4" strokeWidth={2} aria-hidden /> Move down</button>
          </div>
        )}
      </div>
    </Reorder.Item>
  );
}

function Meta({ entry, className }: { entry: Entry; className?: string }) {
  return (
    <span className={clsx("flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-600", className)}>
      {day(entry)}
      {entry.confidential ? <span className="inline-flex items-center gap-1 font-semibold text-accent-strong"><EyeOff className="size-3.5" strokeWidth={2} aria-hidden /> Confidential</span> : !entry.result ? <span>· What changed is missing</span> : backedUp(entry) ? <span>· With proof</span> : null}
    </span>
  );
}

/** Every win in the period with a tick box. A confidential win can be picked on purpose; only its one line is used. */
function PickSheet({ open, onClose, all, ids, onChange }: { open: boolean; onClose: () => void; all: Entry[]; ids: string[]; onChange: (ids: string[]) => void }) {
  const [q, setQ] = useState("");
  const words = q.trim().toLowerCase();
  const shown = words ? all.filter((e) => `${e.did} ${e.result}`.toLowerCase().includes(words)) : all;
  return (
    <Popsheet modal open={open} onClose={onClose} title="Pick your wins" footer={<Button type="button" className="flex-1" onClick={onClose}>Done, {ids.length} picked</Button>}>
      <div className="flex flex-col gap-3">
        {all.length > SEARCH_FROM && <input dir="auto" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your wins" aria-label="Search your wins" className="h-11 w-full rounded-full bg-chip px-4 text-[17px] text-ink placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent" />}
        <ul className="flex flex-col gap-1">
          {shown.map((e) => {
            const on = ids.includes(e.id);
            return (
              <li key={e.id}>
                <button type="button" role="checkbox" aria-checked={on} onClick={() => onChange(on ? ids.filter((id) => id !== e.id) : [...ids, e.id])} className={clsx("flex w-full items-start gap-3 rounded-[18px] p-3 text-left transition-colors", on ? "bg-accent-soft" : "hover:bg-chip")}>
                  <span aria-hidden className={clsx("mt-0.5 flex size-6 flex-none items-center justify-center rounded-lg border-2 transition-colors", on ? "border-accent-strong bg-accent-strong text-white" : "border-track")}>
                    {on && <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={spring}><Check className="size-4" strokeWidth={3} /></motion.span>}
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span dir="auto" className="text-[15px] font-semibold leading-snug text-ink">{becauseSentence(e)}</span>
                    <Meta entry={e} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!shown.length && <p className="text-[15px] text-ink-600">No wins match.</p>}
      </div>
    </Popsheet>
  );
}
