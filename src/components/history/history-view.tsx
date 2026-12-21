"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { track } from "@/lib/analytics";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Award, Bookmark, CalendarDays, Columns3, List, Download, FileDown, FileSpreadsheet, FileText, Search, SlidersHorizontal, X } from "lucide-react";
import clsx from "clsx";
import { PageHeader } from "@/components/shell/page-header";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EntryRow } from "@/components/log/entry-row";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { useEntries } from "@/lib/entry-store";
import { becauseSentence } from "@/lib/polish";
import { proofTypeLabel, type Entry, type ProofType } from "@/lib/types";
import {
  applyFilter,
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
  type Layout,
  type Period,
  type Status,
} from "@/lib/history";
import { useClock } from "@/lib/use-clock";
import { useRoles } from "@/lib/role-packs";
import { BoardView } from "@/components/history/board-view";
import { CalendarView } from "@/components/history/calendar-view";
import { spring } from "@/lib/motion";
import { features } from "@/lib/features";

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
  const [more, setMore] = useState(false);
  const [layout, setLayoutState] = useState<Layout>("list");
  const roles = useRoles();

  function setLayout(l: Layout) {
    if (l === layout) return;
    setLayoutState(l);
    track("view_changed", { view: l });
  }

  if (!now) return <PageSkeleton />;

  const shown = applyFilter(entries, f, new Date(now));
  const groups = groupByWeek(shown);
  const speakers = speakersIn(entries);
  const filtered = !isEmptyFilter(f);
  const set = (patch: Partial<Filter>) => setF({ ...f, ...patch });
  const extra = f.status.length + f.types.length + f.said.length + (f.roles?.length ?? 0);

  /** From the board: a win without a result opens the helper; otherwise show it in the list. */
  function openFromBoard(e: Entry) {
    if (!e.result.trim()) return setHelper([e]);
    setLayout("list");
    set({ q: e.did.slice(0, 60) });
  }

  function saveView() {
    const s = savedFilters.add(name, f, layout);
    setNaming(false);
    setName("");
    toast(`Saved view "${s.name}".`);
  }

  function exportAs(kind: "md" | "csv" | "pdf") {
    if (!shown.length) return;
    track("export", { format: kind, count: shown.length, filtered });
    if (kind === "md") download(`because-record-${stamp()}.md`, toMarkdown(shown, f), "text/markdown;charset=utf-8");
    if (kind === "csv") download(`because-record-${stamp()}.csv`, toCsv(shown), "text/csv;charset=utf-8");
    if (kind === "pdf") {
      window.print();
      return;
    }
    toast(`Exported ${shown.length} ${shown.length === 1 ? "win" : "wins"}. Ready for your review.`);
  }

  return (
    <>
      <div className="flex flex-col gap-5 print:hidden">
        <PageHeader
          title="Record"
          tabs="record"
          summary={
            <span aria-live="polite">
              <span className="font-semibold text-ink tabular">
                {filtered ? <><AnimatedNumber value={shown.length} /> of {entries.length}</> : <AnimatedNumber value={entries.length} />} {entries.length === 1 ? "win" : "wins"}
              </span>
              {" · newest first. Filter, save views and export for reviews."}
            </span>
          }
        />

        <div className="flex items-center gap-2">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-page px-4 shadow-[0_1px_2px_rgba(14,15,12,0.04),0_8px_24px_rgba(75,42,156,0.08)] transition-shadow focus-within:ring-2 focus-within:ring-accent hover:shadow-[0_1px_2px_rgba(14,15,12,0.05),0_12px_28px_rgba(75,42,156,0.14)]">
            <Search className="size-5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden />
            <input data-search dir="auto" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search wins, results and quotes" aria-label="Search" className="min-w-0 flex-1 bg-transparent text-[16px] text-ink placeholder:text-ink-400 focus:outline-none" />
            {f.q ? (
              <button type="button" aria-label="Clear search" onClick={() => set({ q: "" })} className="flex size-8 items-center justify-center rounded-full text-ink-600 hover:bg-chip"><X className="size-4" aria-hidden /></button>
            ) : features.keyboardShortcuts ? (
              <kbd className="hidden rounded-md bg-chip px-1.5 py-0.5 text-[13px] font-semibold text-ink-600 desktop:inline">/</kbd>
            ) : null}
          </label>
          <motion.button
            type="button"
            aria-expanded={more}
            aria-controls="more-filters"
            onClick={() => setMore((v) => !v)}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.95 }}
            className={clsx("inline-flex h-12 flex-none items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors", more || extra ? "bg-accent text-accent-ink" : "bg-chip text-ink hover:bg-accent-soft")}
          >
            <SlidersHorizontal className="size-4" strokeWidth={1.75} aria-hidden />
            Filters{extra ? ` · ${extra}` : ""}
          </motion.button>
        </div>

        <div className="flex flex-col gap-3 tablet:flex-row tablet:items-center">
          <div role="group" aria-label="When" className="-mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] tablet:mx-0 tablet:flex-wrap tablet:px-0 [&>*]:shrink-0">
            {(Object.keys(periodLabel) as Period[]).map((p) => (
              <Chip key={p} selected={f.period === p} onClick={() => set({ period: p })}>{periodLabel[p]}</Chip>
            ))}
          </div>
          <LayoutSwitch value={layout} onChange={setLayout} />
        </div>

        <AnimatePresence initial={false}>
          {more && (
            <motion.div id="more-filters" key="more" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
              <div className="flex flex-col gap-3 rounded-[20px] bg-surface p-4">
                <FilterRow label="Show">
                  {(Object.keys(statusLabel) as Status[]).map((s) => (
                    <Chip key={s} selected={f.status.includes(s)} className={f.status.includes(s) ? undefined : "bg-page!"} onClick={() => set({ status: toggle(f.status, s) })}>{statusLabel[s]}</Chip>
                  ))}
                </FilterRow>
                <FilterRow label="Proof type">
                  {(Object.keys(proofTypeLabel) as ProofType[]).map((t) => (
                    <Chip key={t} selected={f.types.includes(t)} className={f.types.includes(t) ? undefined : "bg-page!"} onClick={() => set({ types: toggle(f.types, t) })}>{proofTypeLabel[t]}</Chip>
                  ))}
                </FilterRow>
                {roles.profiles.length > 1 && (
                  <FilterRow label="Role">
                    {roles.profiles.map((p) => {
                      const on = (f.roles ?? []).includes(p.id);
                      return <Chip key={p.id} selected={on} className={on ? undefined : "bg-page!"} onClick={() => set({ roles: toggle(f.roles ?? [], p.id) })}>{p.name}</Chip>;
                    })}
                  </FilterRow>
                )}
                {speakers.length > 0 && (
                  <FilterRow label="Who said it">
                    {speakers.map((r) => (
                      <Chip key={r} selected={f.said.includes(r)} className={f.said.includes(r) ? undefined : "bg-page!"} onClick={() => set({ said: toggle(f.said, r) })}>{r}</Chip>
                    ))}
                  </FilterRow>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {(saved.length > 0 || filtered) && (
          <div className="flex flex-wrap items-center gap-2">
            {saved.map((s) => (
              <span key={s.id} className="inline-flex items-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-ink">
                <button type="button" onClick={() => { setF(s.filter); if (s.layout) setLayout(s.layout === "board" && !features.boardView ? "list" : s.layout); }} className="flex items-center gap-1.5 py-2 pl-3 pr-1" title={describeFilter(s.filter)}>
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
        ) : layout === "board" && features.boardView ? (
          <BoardView entries={shown} onOpen={openFromBoard} />
        ) : layout === "calendar" ? (
          <CalendarView entries={shown} now={now} onFixResult={(x) => setHelper([x])} />
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((g) => (
              <motion.section key={g.key} aria-label={weekTitle(g.start)} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={spring}>
                <h2 className="sticky top-16 z-10 -mx-1 flex items-center gap-2 bg-page/85 px-1 py-2 text-[15px] font-semibold text-ink backdrop-blur">
                  <span className="size-2 rounded-full bg-accent-strong" aria-hidden />
                  {weekTitle(g.start)}
                  <span className="text-[13px] font-medium text-ink-600 tabular">· {g.items.length} {g.items.length === 1 ? "win" : "wins"}</span>
                </h2>
                <ul className="flex flex-col">
                  <AnimatePresence>
                    {g.items.map((e, i) => <EntryRow key={e.id} index={i} entry={e} onFixResult={(x) => setHelper([x])} />)}
                  </AnimatePresence>
                </ul>
              </motion.section>
            ))}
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
          <Link href="/review-pack" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-accent-strong px-4 text-[14px] font-semibold text-white transition-shadow hover:shadow-[0_8px_20px_rgba(75,42,156,0.28)]">
            <Award className="size-4" strokeWidth={1.75} aria-hidden /> Review pack
          </Link>
        </div>
      </div>

      <PrintView entries={shown} filter={f} />
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </>
  );
}

const layouts: { id: Layout; label: string; Icon: typeof List }[] = [
  { id: "list", label: "List", Icon: List },
  { id: "board", label: "Board", Icon: Columns3 },
  { id: "calendar", label: "Calendar", Icon: CalendarDays },
].filter((l) => l.id !== "board" || features.boardView) as { id: Layout; label: string; Icon: typeof List }[];

/** List or calendar (board by proof type behind a switch). A segmented control with a sliding pill. */
function LayoutSwitch({ value, onChange }: { value: Layout; onChange: (l: Layout) => void }) {
  return (
    <div role="radiogroup" aria-label="Layout" className="flex flex-none self-start rounded-full bg-chip p-1 tablet:self-auto">
      {layouts.map(({ id, label, Icon }) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(id)}
            className={clsx("relative inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors", on ? "text-accent-ink" : "text-ink-600 hover:text-ink")}
          >
            {on && <motion.span layoutId="layout-pill" transition={spring} className="absolute inset-0 rounded-full bg-accent" aria-hidden />}
            <Icon className="relative size-4" strokeWidth={1.75} aria-hidden />
            <span className="relative">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5 tablet:flex-row tablet:items-center tablet:gap-3">
      <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-600 tablet:w-24 tablet:shrink-0">{label}</span>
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
                <p className="text-[13px] text-black/70">
                  {new Date(e.loggedAt).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" })}
                  {e.proofType ? ` · ${proofTypeLabel[e.proofType]}` : ""}
                  {!e.confidential && e.proofs?.filter((p) => p.kind === "quote" && p.text).map((p) => ` · "${p.text}"${p.speakerRole ? ` (${p.speakerRole})` : ""}`).join("")}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-6 text-[13px] text-black/60">Made with Because. Private record kept by its owner.</p>
    </div>
  );
}
