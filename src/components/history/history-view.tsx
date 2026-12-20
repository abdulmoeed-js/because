"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, Download, FileDown, FileSpreadsheet, FileText, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Card, IconRing } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { EntryRow } from "@/components/log/entry-row";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { useEntries } from "@/lib/entry-store";
import { becauseSentence } from "@/lib/polish";
import { proofTypeLabel, type Entry, type ProofType } from "@/lib/types";
import {
  allLocalData,
  applyFilter,
  deleteAllLocalData,
  describeFilter,
  download,
  EMPTY_FILTER,
  groupByWeek,
  isEmptyFilter,
  periodLabel,
  savedFilters,
  speakersIn,
  statusLabel,
  toCsv,
  toMarkdown,
  useSavedFilters,
  weekTitle,
  type Filter,
  type Period,
  type Status,
} from "@/lib/history";
import { useClock } from "@/lib/use-clock";
import { pop, spring } from "@/lib/motion";

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const stamp = () => new Date().toISOString().slice(0, 10);

export function HistoryView() {
  const now = useClock();
  const entries = useEntries();
  const saved = useSavedFilters();
  const [f, setF] = useState<Filter>(EMPTY_FILTER);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [helper, setHelper] = useState<Entry[] | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!now) return <div className="h-[60vh]" aria-busy="true" />;

  const shown = applyFilter(entries, f, new Date(now));
  const groups = groupByWeek(shown);
  const speakers = speakersIn(entries);
  const filtered = !isEmptyFilter(f);
  const set = (patch: Partial<Filter>) => setF({ ...f, ...patch });

  function saveView() {
    const s = savedFilters.add(name, f);
    setNaming(false);
    setName("");
    toast(`Saved view "${s.name}".`);
  }

  function exportAs(kind: "md" | "csv" | "pdf") {
    if (!shown.length) return;
    if (kind === "md") download(`because-record-${stamp()}.md`, toMarkdown(shown, f), "text/markdown;charset=utf-8");
    if (kind === "csv") download(`because-record-${stamp()}.csv`, toCsv(shown), "text/csv;charset=utf-8");
    if (kind === "pdf") {
      window.print();
      return;
    }
    toast(`Exported ${shown.length} ${shown.length === 1 ? "win" : "wins"}. Ready for your review.`);
  }

  function deleteAll() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 4000);
      return;
    }
    deleteAllLocalData();
    window.location.reload();
  }

  return (
    <>
      <div className="flex flex-col gap-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-bold leading-[38px] tracking-[-0.015em]">History</h1>
          <motion.span key={shown.length} variants={pop} initial="hidden" animate="show" className="rounded-full bg-accent px-3.5 py-2 text-[13px] font-semibold text-accent-ink tabular">
            {filtered ? `${shown.length} of ${entries.length}` : entries.length} {entries.length === 1 ? "win" : "wins"}
          </motion.span>
        </div>

        <label className="flex h-12 items-center gap-2.5 rounded-full bg-page px-4 shadow-[0_1px_2px_rgba(14,15,12,0.04),0_8px_24px_rgba(75,42,156,0.08)] focus-within:ring-2 focus-within:ring-accent">
          <Search className="size-5 text-accent-strong" strokeWidth={1.75} aria-hidden />
          <input dir="auto" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search what you did, results and quotes" aria-label="Search" className="min-w-0 flex-1 bg-transparent text-[16px] text-ink placeholder:text-ink-400 focus:outline-none" />
          {f.q && (
            <button type="button" aria-label="Clear search" onClick={() => set({ q: "" })} className="rounded-full p-1 text-ink-600 hover:bg-chip"><X className="size-4" aria-hidden /></button>
          )}
        </label>

        <div className="flex flex-col gap-3">
          <FilterRow label="When">
            {(Object.keys(periodLabel) as Period[]).map((p) => (
              <Chip key={p} selected={f.period === p} onClick={() => set({ period: p })}>{periodLabel[p]}</Chip>
            ))}
          </FilterRow>
          <FilterRow label="Show">
            {(Object.keys(statusLabel) as Status[]).map((s) => (
              <Chip key={s} selected={f.status.includes(s)} onClick={() => set({ status: toggle(f.status, s) })}>{statusLabel[s]}</Chip>
            ))}
          </FilterRow>
          <FilterRow label="Proof type">
            {(Object.keys(proofTypeLabel) as ProofType[]).map((t) => (
              <Chip key={t} selected={f.types.includes(t)} onClick={() => set({ types: toggle(f.types, t) })}>{proofTypeLabel[t]}</Chip>
            ))}
          </FilterRow>
          {speakers.length > 0 && (
            <FilterRow label="Who said it">
              {speakers.map((r) => (
                <Chip key={r} selected={f.said.includes(r)} onClick={() => set({ said: toggle(f.said, r) })}>{r}</Chip>
              ))}
            </FilterRow>
          )}
        </div>

        {(saved.length > 0 || filtered) && (
          <div className="flex flex-wrap items-center gap-2">
            {saved.map((s) => (
              <span key={s.id} className="inline-flex items-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-ink">
                <button type="button" onClick={() => setF(s.filter)} className="flex items-center gap-1.5 py-2 pl-3 pr-1" title={describeFilter(s.filter)}>
                  <Bookmark className="size-3.5" fill="currentColor" aria-hidden /> {s.name}
                </button>
                <button type="button" aria-label={`Remove saved view ${s.name}`} onClick={() => savedFilters.remove(s.id)} className="mr-1 rounded-full p-1 hover:bg-accent/50"><X className="size-3.5" aria-hidden /></button>
              </span>
            ))}
            {filtered && !naming && (
              <>
                <button type="button" onClick={() => setNaming(true)} className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-accent px-3 py-1.5 text-[13px] font-semibold text-accent-strong hover:bg-accent-soft">
                  <Bookmark className="size-3.5" aria-hidden /> Save this view
                </button>
                <button type="button" onClick={() => setF(EMPTY_FILTER)} className="px-2 text-[13px] font-medium text-ink-600 underline-offset-4 hover:underline">Clear filters</button>
              </>
            )}
            <AnimatePresence>
              {naming && (
                <motion.form key="name" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: "auto" }} exit={{ opacity: 0, width: 0 }} transition={spring} onSubmit={(e) => { e.preventDefault(); saveView(); }} className="flex items-center gap-1.5 overflow-hidden">
                  <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. Q4 review" aria-label="Saved view name" className="h-9 w-44 rounded-full bg-chip px-3 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-accent" />
                  <Button type="submit" className="h-9 px-3.5 text-[14px]">Save</Button>
                  <button type="button" aria-label="Cancel" onClick={() => setNaming(false)} className="rounded-full p-1.5 text-ink-600 hover:bg-chip"><X className="size-4" aria-hidden /></button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 rounded-[20px] bg-accent-soft p-3">
          <span className="flex w-full items-center gap-2 pl-1 text-[14px] font-semibold text-accent-ink tablet:w-auto">
            <Download className="size-4" strokeWidth={1.75} aria-hidden /> Export {filtered ? "this view" : "everything"}
          </span>
          <span className="hidden flex-1 tablet:block" />
          <ExportButton icon={<FileText className="size-4" strokeWidth={1.75} aria-hidden />} label="Markdown" disabled={!shown.length} onClick={() => exportAs("md")} />
          <ExportButton icon={<FileSpreadsheet className="size-4" strokeWidth={1.75} aria-hidden />} label="CSV" disabled={!shown.length} onClick={() => exportAs("csv")} />
          <ExportButton icon={<FileDown className="size-4" strokeWidth={1.75} aria-hidden />} label="PDF" disabled={!shown.length} onClick={() => exportAs("pdf")} />
        </div>

        {entries.length === 0 ? (
          <div className="rounded-[var(--radius-action)] border-[1.5px] border-dashed border-accent bg-accent-soft/60 p-6 text-center">
            <p className="font-semibold text-accent-ink">Nothing here yet.</p>
            <p className="mt-1 text-sm text-ink-600">Every win you log shows up here, grouped by week.</p>
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-[var(--radius-action)] bg-surface p-6 text-center">
            <p className="font-semibold text-ink">No wins match these filters.</p>
            <button type="button" onClick={() => setF(EMPTY_FILTER)} className="mt-2 text-sm font-semibold text-accent-strong hover:underline">Clear filters</button>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((g) => (
              <section key={g.key} aria-label={weekTitle(g.start)}>
                <h2 className="sticky top-16 z-10 -mx-1 flex items-center gap-2 bg-page/85 px-1 py-2 text-[15px] font-semibold text-ink backdrop-blur">
                  <span className="size-2 rounded-full bg-accent-strong" aria-hidden />
                  {weekTitle(g.start)}
                  <span className="text-[13px] font-medium text-ink-600 tabular">· {g.items.length} {g.items.length === 1 ? "win" : "wins"}</span>
                </h2>
                <ul className="flex flex-col">
                  <AnimatePresence initial={false}>
                    {g.items.map((e) => <EntryRow key={e.id} entry={e} onFixResult={(x) => setHelper([x])} />)}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}

        <Card className="mt-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <IconRing><Download className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
            <div>
              <h2 className="text-[17px] font-bold text-ink">Your data</h2>
              <p className="text-[13px] text-ink-600">It&apos;s yours. Take all of it, or wipe it, any time.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={() => { download(`because-all-data-${stamp()}.json`, JSON.stringify(allLocalData(), null, 2), "application/json"); toast("Downloaded all your data."); }}>
              <Download className="size-4" strokeWidth={1.75} aria-hidden /> Download all my data
            </Button>
            <Button type="button" variant="ghost" className={clsx("text-danger", confirmDelete && "bg-danger/10")} onClick={deleteAll}>
              <Trash2 className="size-4" strokeWidth={1.75} aria-hidden /> {confirmDelete ? "Tap again to delete everything" : "Delete everything on this device"}
            </Button>
          </div>
        </Card>
      </div>

      <PrintView entries={shown} filter={f} />
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5 tablet:flex-row tablet:items-center tablet:gap-3">
      <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-600 tablet:w-24 tablet:shrink-0">{label}</span>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] tablet:mx-0 tablet:flex-wrap tablet:overflow-visible tablet:px-0 tablet:pb-0 [&>*]:shrink-0">{children}</div>
    </div>
  );
}

function ExportButton({ icon, label, onClick, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.95 }} transition={spring} onClick={onClick} disabled={disabled} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-page px-4 text-[14px] font-semibold text-accent-strong shadow-sm hover:bg-white disabled:opacity-50">
      {icon} {label}
    </motion.button>
  );
}

/** Only visible when printing: a clean document for "Save as PDF". */
function PrintView({ entries, filter }: { entries: Entry[]; filter: Filter }) {
  return (
    <div className="hidden text-black print:block">
      <h1 className="text-2xl font-bold">My record</h1>
      <p className="mt-1 text-sm">{describeFilter(filter)} · {entries.length} {entries.length === 1 ? "win" : "wins"}</p>
      {groupByWeek(entries).map((g) => (
        <section key={g.key} className="mt-5 break-inside-avoid-page">
          <h2 className="border-b border-black/20 pb-1 text-base font-bold">{weekTitle(g.start)}</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {g.items.map((e) => (
              <li key={e.id} className="break-inside-avoid text-sm">
                <p className="font-semibold">{becauseSentence(e)}</p>
                <p className="text-xs text-black/70">
                  {new Date(e.loggedAt).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" })}
                  {e.proofType ? ` · ${proofTypeLabel[e.proofType]}` : ""}
                  {!e.confidential && e.proofs?.filter((p) => p.kind === "quote" && p.text).map((p) => ` · "${p.text}"${p.speakerRole ? ` (${p.speakerRole})` : ""}`).join("")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-6 text-xs text-black/60">Made with Because. Private record kept by its owner.</p>
    </div>
  );
}
