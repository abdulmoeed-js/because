"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { track } from "@/lib/analytics";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, ChevronDown, FileDown, FileSpreadsheet, FileText, Search, SlidersHorizontal, X, type LucideIcon } from "lucide-react";
import clsx from "clsx";
import { PageHeader } from "@/components/shell/page-header";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DateJump } from "@/components/ui/date-jump";
import { PillSelect } from "@/components/ui/pill-select";
import { Segmented } from "@/components/ui/segmented";
import { outlined, pickedCls } from "@/components/ui/controls";
import { Popsheet } from "@/components/ui/popsheet";
import { dayKey } from "@/lib/days";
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
  proofLine,
  savedFilters,
  speakersIn,
  statusLabel,
  toCsv,
  toMarkdown,
  useSavedFilters,
  weekTitle,
  type Filter,
  type Layout,
  type SavedFilter,
  type Status,
} from "@/lib/history";
import { workStamp } from "@/lib/work-time";
import { useClock } from "@/lib/use-clock";
import { useRoles } from "@/lib/role-packs";
import { BoardView } from "@/components/history/board-view";
import { ProofBoard } from "@/components/history/proof-board";
import { CalendarView } from "@/components/history/calendar-view";
import { spring } from "@/lib/motion";
import { features } from "@/lib/features";
import { openWinForm } from "@/lib/win-form";

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const stamp = () => new Date().toISOString().slice(0, 10);

export function HistoryView() {
  const now = useClock();
  const entries = useEntries();
  const saved = useSavedFilters();
  const [f, setF] = useState<Filter>(EMPTY_FILTER);
  const [name, setName] = useState("");
  const [helper, setHelper] = useState<Entry[] | null>(null);
  const [panel, setPanel] = useState(false);
  const [jump, setJump] = useState<string | null>(null); // day picked with "Go to date"
  const [layout, setLayoutState] = useState<Layout>("list");
  const roles = useRoles();

  function setLayout(l: Layout) {
    if (l === layout) return;
    setJump(null);
    setLayoutState(l);
    track("view_changed", { view: l });
  }

  if (!now) return <PageSkeleton />;

  const shown = applyFilter(entries, f, new Date(now));
  const groups = groupByWeek(shown);
  const speakers = speakersIn(entries);
  const filtered = !isEmptyFilter(f);
  const set = (patch: Partial<Filter>) => setF({ ...f, ...patch });

  /** Open the calendar on one day. Filters are cleared so nothing from that day is hidden. */
  function goToDate(key: string) {
    setF(EMPTY_FILTER);
    setLayoutState("calendar");
    setPanel(false);
    setJump(key);
    track("view_changed", { view: "calendar" });
  }

  function clear() {
    setF(EMPTY_FILTER);
    setLayout("list");
  }

  function openSaved(s: SavedFilter) {
    setF(s.filter);
    setLayout(s.layout && (s.layout !== "board" || features.boardView) ? s.layout : "list");
    setPanel(false);
  }

  /** Everything that is on, as a chip that turns itself off. */
  const active = [
    ...(layout !== "list" ? [{ key: "layout", label: `${LAYOUTS.find((l) => l.id === layout)?.label} view`, off: () => setLayout("list") }] : []),
    ...(f.period !== "all" ? [{ key: "period", label: periodLabel[f.period], off: () => set({ period: "all" }) }] : []),
    ...f.status.map((s) => ({ key: s, label: statusLabel[s], off: () => set({ status: toggle(f.status, s) }) })),
    ...f.types.map((t) => ({ key: t, label: proofTypeLabel[t], off: () => set({ types: toggle(f.types, t) }) })),
    ...f.said.map((r) => ({ key: `said-${r}`, label: `${r} said`, off: () => set({ said: toggle(f.said, r) }) })),
    ...(f.roles ?? []).map((id) => ({ key: `role-${id}`, label: roles.profiles.find((p) => p.id === id)?.name ?? "Role", off: () => set({ roles: toggle(f.roles ?? [], id) }) })),
  ];

  /** From the board: a win without a result opens the helper; otherwise show it in the list. */
  function openFromBoard(e: Entry) {
    if (!e.result.trim()) return setHelper([e]);
    setLayout("list");
    set({ q: e.did.slice(0, 60) });
  }

  function saveView() {
    const s = savedFilters.add(name, f, layout);
    setName("");
    setPanel(false);
    toast(`Saved view "${s.name}".`);
  }

  function exportAs(kind: "md" | "csv" | "pdf") {
    if (!shown.length) return;
    track("export", { format: kind, count: shown.length, filtered });
    if (kind === "md") download(`because-record-${stamp()}.md`, toMarkdown(shown, f), "text/markdown;charset=utf-8");
    if (kind === "csv") download(`because-record-${stamp()}.csv`, toCsv(shown), "text/csv;charset=utf-8");
    setPanel(false);
    if (kind === "pdf") {
      setTimeout(() => window.print(), 250); // let the menu close first
      return;
    }
    toast(`Exported ${shown.length} ${shown.length === 1 ? "win" : "wins"}. Ready for your review.`);
  }

  return (
    <>
      <div className="flex flex-col gap-5 print:hidden">
        <PageHeader title="Record" />

        {entries.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-page px-4 shadow-[0_1px_2px_rgba(14,15,12,0.04),0_8px_24px_rgba(75,42,156,0.08)] transition-shadow focus-within:ring-2 focus-within:ring-accent hover:shadow-[0_1px_2px_rgba(14,15,12,0.05),0_12px_28px_rgba(75,42,156,0.14)]">
              <Search className="size-5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden />
              <input data-search dir="auto" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search your wins" aria-label="Search your wins and quotes" className="min-w-0 flex-1 bg-transparent text-[17px] text-ink placeholder:text-ink-400 focus:outline-none" />
              {f.q && <button type="button" aria-label="Clear search" onClick={() => set({ q: "" })} className="-mr-2 flex size-11 items-center justify-center rounded-full text-ink-600 hover:bg-chip"><X className="size-4" aria-hidden /></button>}
            </label>
            <motion.button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={panel}
              onClick={() => setPanel(true)}
              whileTap={{ scale: 0.95 }}
              className={clsx("inline-flex h-12 flex-none items-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-colors", active.length ? pickedCls : outlined)}
            >
              <SlidersHorizontal className="size-4" strokeWidth={1.75} aria-hidden />
              Filters{active.length ? <span className="tabular"><span aria-hidden>· </span>{active.length}</span> : null}
            </motion.button>
          </div>
        )}

        <Popsheet
          modal
          open={panel}
          onClose={() => setPanel(false)}
          title="Filters"
          footer={
            <>
              <Button type="button" variant="ghost" disabled={!filtered && layout === "list"} onClick={clear}>Clear all</Button>
              <Button type="button" className="flex-1" onClick={() => setPanel(false)}>
                {shown.length ? `Show ${shown.length} ${shown.length === 1 ? "win" : "wins"}` : "No wins match"}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-6">
            {saved.length > 0 && (
              <FilterRow label="Saved views">
                {saved.map((s) => (
                  <span key={s.id} className="inline-flex items-center rounded-full bg-accent-soft text-[15px] font-semibold text-accent-ink">
                    <button type="button" onClick={() => openSaved(s)} className="flex min-h-11 items-center gap-1.5 pl-3.5 pr-1" title={describeFilter(s.filter)}>
                      <Bookmark className="size-4" fill="currentColor" aria-hidden /> {s.name}
                    </button>
                    <button type="button" aria-label={`Remove saved view ${s.name}`} onClick={() => savedFilters.remove(s.id)} className="flex size-11 items-center justify-center rounded-full hover:bg-accent/50"><X className="size-4" aria-hidden /></button>
                  </span>
                ))}
              </FilterRow>
            )}
            <FilterRow label="Show as">
              <Segmented label="Show as" options={LAYOUTS} value={layout} onChange={setLayout} />
            </FilterRow>
            <FilterRow label="When">
              <PillSelect label="Date range" options={periodLabel} value={f.period} on={f.period !== "all"} onChange={(period) => set({ period })} />
              <DateJump label="Pick a date" max={dayKey(new Date(now))} onPick={goToDate} />
            </FilterRow>
            <FilterRow label="Only show">
              {(Object.keys(statusLabel) as Status[]).map((s) => (
                <Chip key={s} selected={f.status.includes(s)} onClick={() => set({ status: toggle(f.status, s) })}>{statusLabel[s]}</Chip>
              ))}
            </FilterRow>

            <Fold label="More filters" startOpen={f.types.length + f.said.length + (f.roles?.length ?? 0) > 0}>
              <FilterRow label="Kind of proof">
                {(Object.keys(proofTypeLabel) as ProofType[]).map((t) => (
                  <Chip key={t} selected={f.types.includes(t)} onClick={() => set({ types: toggle(f.types, t) })}>{proofTypeLabel[t]}</Chip>
                ))}
              </FilterRow>
              {roles.profiles.length > 1 && (
                <FilterRow label="Role">
                  {roles.profiles.map((p) => {
                    const on = (f.roles ?? []).includes(p.id);
                    return <Chip key={p.id} selected={on} onClick={() => set({ roles: toggle(f.roles ?? [], p.id) })}>{p.name}</Chip>;
                  })}
                </FilterRow>
              )}
              {speakers.length > 0 && (
                <FilterRow label="Who said it">
                  {speakers.map((r) => (
                    <Chip key={r} selected={f.said.includes(r)} onClick={() => set({ said: toggle(f.said, r) })}>{r}</Chip>
                  ))}
                </FilterRow>
              )}
            </Fold>

            <Fold label={`Export ${filtered ? "these" : "all"} wins`}>
              <div className="flex flex-col gap-1">
                <ExportRow icon={FileDown} label="PDF" hint="To print or attach to a review" disabled={!shown.length} onClick={() => exportAs("pdf")} />
                <ExportRow icon={FileText} label="Markdown" hint="To paste into Notion or a doc" disabled={!shown.length} onClick={() => exportAs("md")} />
                <ExportRow icon={FileSpreadsheet} label="CSV" hint="To open in Excel or Sheets" disabled={!shown.length} onClick={() => exportAs("csv")} />
              </div>
            </Fold>

            {active.length > 0 && (saved.length > 0 || entries.length >= SAVED_VIEWS_FROM) && (
              <Fold label="Save this view">
                <form onSubmit={(e) => { e.preventDefault(); saveView(); }} className="flex items-center gap-2">
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. Q4 review" aria-label="Saved view name" className="h-12 min-w-0 flex-1 rounded-full bg-chip px-4 text-[17px] text-ink placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-strong" />
                  <Button type="submit" variant="secondary">Save</Button>
                </form>
              </Fold>
            )}
          </div>
        </Popsheet>

        <p aria-live="polite" className="sr-only">{filtered ? `${shown.length} of ${entries.length} wins match` : ""}</p>

        {(filtered || active.length > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {filtered && <span className="mr-1 text-[15px] font-semibold text-ink tabular">{shown.length} of {entries.length}</span>}
            {active.map((x) => (
              <button key={x.key} type="button" onClick={x.off} aria-label={`Remove filter: ${x.label}`} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-accent-soft pl-3.5 pr-2.5 text-[15px] font-semibold text-accent-strong ring-[1.5px] ring-inset ring-accent-strong transition-colors hover:bg-pressed">
                {x.label} <X className="size-4" strokeWidth={2.25} aria-hidden />
              </button>
            ))}
            <button type="button" onClick={clear} className="min-h-11 px-2 text-[15px] font-semibold text-ink-600 underline-offset-4 hover:underline">Clear all</button>
          </div>
        )}

        {entries.length === 0 ? (
          <div className="rounded-[var(--radius-action)] border-[1.5px] border-dashed border-accent bg-accent-soft/60 p-6 text-center">
            <p className="font-semibold text-accent-ink">Your wins will appear here.</p>
            <Button type="button" className="mt-3 h-11" onClick={() => openWinForm()}>Add a win</Button>
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-[var(--radius-action)] bg-surface p-6 text-center">
            <p className="font-semibold text-ink">{f.q ? `No wins match "${f.q.trim()}".` : "No wins match these filters."}</p>
            <p className="mt-1 text-[15px] text-ink-600">Try fewer words, a longer date range or fewer filters.</p>
            <button type="button" onClick={() => clear()} className="mt-2 min-h-11 text-[15px] font-semibold text-accent-strong hover:underline">Clear all</button>
          </div>
        ) : layout === "board" && features.boardView ? (
          <BoardView entries={shown} onOpen={openFromBoard} />
        ) : layout === "proof" ? (
          <ProofBoard entries={shown} filtered={filtered} onFixResult={(x) => setHelper([x])} />
        ) : layout === "calendar" ? (
          <CalendarView key={jump ?? "calendar"} initialDay={jump} filtered={filtered} entries={shown} now={now} onFixResult={(x) => setHelper([x])} />
        ) : (
          <div className="flex flex-col gap-6">
            {groups.map((g) => (
              <motion.section key={g.key} aria-label={weekTitle(g.start)} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={spring}>
                <h2 className="sticky top-16 z-10 -mx-1 flex items-center gap-2 bg-page/85 px-1 py-2 text-[15px] font-semibold text-ink backdrop-blur">
                  <span className="size-2 rounded-full bg-accent-strong" aria-hidden />
                  {weekTitle(g.start)}
                  <span className="text-[13px] font-medium text-ink-600 tabular">· {g.items.length} {g.items.length === 1 ? "win" : "wins"}</span>
                </h2>
                <ul className="flex flex-col gap-2">
                  <AnimatePresence>
                    {g.items.map((e, i) => <EntryRow key={e.id} index={i} entry={e} showDay onFixResult={(x) => setHelper([x])} />)}
                  </AnimatePresence>
                </ul>
              </motion.section>
            ))}
          </div>
        )}
      </div>

      <PrintView entries={shown} filter={f} />
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </>
  );
}

const LAYOUTS = ([
  { id: "list", label: "List" },
  { id: "proof", label: "Proof" },
  { id: "board", label: "Board" },
  { id: "calendar", label: "Calendar" },
] as { id: Layout; label: string }[]).filter((l) => l.id !== "board" || features.boardView);

/** Saving a view is offered once a record is long enough to need one. */
const SAVED_VIEWS_FROM = 20;

/** One line in the sheet that opens to more. */
function Fold({ label, startOpen = false, children }: { label: string; startOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="-my-2 flex flex-col">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-[15px] font-semibold text-accent-strong">
        {label}
        <ChevronDown className={clsx("size-5 transition-transform", open && "rotate-180")} strokeWidth={1.75} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="more" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="-mx-1 overflow-hidden px-1">
            <div className="flex flex-col gap-5 pb-2 pt-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold text-ink-600">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function ExportRow({ icon: Icon, label, hint, onClick, disabled }: { icon: LucideIcon; label: string; hint: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="group -mx-2 flex min-h-14 items-center gap-3 rounded-2xl px-2 text-left transition-colors hover:bg-accent-soft disabled:pointer-events-none disabled:opacity-50">
      <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-strong transition-colors group-hover:bg-page"><Icon className="size-5" strokeWidth={1.75} aria-hidden /></span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        <span className="text-[15px] text-ink-600">{hint}</span>
      </span>
    </button>
  );
}

/** Only visible when printing: a clean document for "Save as PDF". */
function PrintView({ entries, filter }: { entries: Entry[]; filter: Filter }) {
  return (
    <div className="hidden text-black print:block">
      <h1 className="text-[24px] font-bold">My record</h1>
      <p className="mt-1 text-[15px]">{describeFilter(filter)} · {entries.length} {entries.length === 1 ? "win" : "wins"}</p>
      {groupByWeek(entries).map((g) => (
        <section key={g.key} className="mt-5 break-inside-avoid-page">
          <h2 className="border-b border-black/20 pb-1 text-[17px] font-bold">{weekTitle(g.start)}</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {g.items.map((e) => (
              <li key={e.id} className="break-inside-avoid text-[15px]">
                <p dir="auto" className="font-semibold">{becauseSentence(e)}</p>
                <p className="text-[13px] text-black/70 wrap-anywhere">
                  {workStamp(e)}
                  {e.proofType ? ` · ${proofTypeLabel[e.proofType]}` : ""}
                  {proofLine(e) && ` · ${proofLine(e)}`}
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
