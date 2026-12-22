"use client";

import { PageSkeleton } from "@/components/ui/skeleton";
import { track } from "@/lib/analytics";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Bookmark, CalendarDays, ChevronDown, Columns3, List, Download, FileDown, FileSpreadsheet, FileText, Search, SlidersHorizontal, X } from "lucide-react";
import clsx from "clsx";
import { PageHeader } from "@/components/shell/page-header";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { DateJump } from "@/components/ui/date-jump";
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
  type Period,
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
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [helper, setHelper] = useState<Entry[] | null>(null);
  const [panel, setPanel] = useState<"filters" | "export" | null>(null);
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
  const extra = f.status.length + f.types.length + f.said.length + (f.roles?.length ?? 0);

  /** Open the calendar on one day. Filters are cleared so nothing from that day is hidden. */
  function goToDate(key: string) {
    setF(EMPTY_FILTER);
    setLayoutState("calendar");
    setJump(key);
    track("view_changed", { view: "calendar" });
  }

  /** Every filter that is on, as a chip that turns itself off. */
  const active = [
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
    setNaming(false);
    setName("");
    toast(`Saved view "${s.name}".`);
  }

  function exportAs(kind: "md" | "csv" | "pdf") {
    if (!shown.length) return;
    track("export", { format: kind, count: shown.length, filtered });
    if (kind === "md") download(`because-record-${stamp()}.md`, toMarkdown(shown, f), "text/markdown;charset=utf-8");
    if (kind === "csv") download(`because-record-${stamp()}.csv`, toCsv(shown), "text/csv;charset=utf-8");
    setPanel(null);
    if (kind === "pdf") {
      setTimeout(() => window.print(), 250); // let the menu close first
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
          actions={
            <div className="relative">
              <Button type="button" variant="secondary" className="h-11 px-4 text-[14px]" aria-haspopup="dialog" aria-expanded={panel === "export"} disabled={!entries.length} onClick={() => setPanel(panel === "export" ? null : "export")}>
                <Download className="size-4" strokeWidth={1.75} aria-hidden /> Export
              </Button>
              <Popsheet open={panel === "export"} onClose={() => setPanel(null)} title="Export your wins" className="w-[340px]!">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <PeriodSelect value={f.period} onChange={(period) => set({ period })} />
                    <span aria-live="polite" className="text-[14px] font-semibold text-ink tabular">{shown.length} {shown.length === 1 ? "win" : "wins"}</span>
                  </div>
                  {active.some((x) => x.key !== "period") || f.q ? <p className="text-[13px] text-ink-600">Your search and filters also apply.</p> : null}
                  <div className="flex flex-col gap-1">
                    <ExportRow icon={FileDown} label="PDF" hint="To print or attach to a review" disabled={!shown.length} onClick={() => exportAs("pdf")} />
                    <ExportRow icon={FileText} label="Markdown" hint="To paste into Notion or a doc" disabled={!shown.length} onClick={() => exportAs("md")} />
                    <ExportRow icon={FileSpreadsheet} label="CSV" hint="To open in Excel or Sheets" disabled={!shown.length} onClick={() => exportAs("csv")} />
                  </div>
                </div>
              </Popsheet>
            </div>
          }
        />

        <div className="flex items-center gap-2">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-page px-4 shadow-[0_1px_2px_rgba(14,15,12,0.04),0_8px_24px_rgba(75,42,156,0.08)] transition-shadow focus-within:ring-2 focus-within:ring-accent hover:shadow-[0_1px_2px_rgba(14,15,12,0.05),0_12px_28px_rgba(75,42,156,0.14)]">
            <Search className="size-5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden />
            <input data-search dir="auto" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search your wins" aria-label="Search wins, results and quotes" className="min-w-0 flex-1 bg-transparent text-[16px] text-ink placeholder:text-ink-400 focus:outline-none" />
            {f.q ? (
              <button type="button" aria-label="Clear search" onClick={() => set({ q: "" })} className="flex size-9 items-center justify-center rounded-full text-ink-600 hover:bg-chip"><X className="size-4" aria-hidden /></button>
            ) : features.keyboardShortcuts ? (
              <kbd className="hidden rounded-md bg-chip px-1.5 py-0.5 text-[13px] font-semibold text-ink-600 desktop:inline">/</kbd>
            ) : null}
          </label>
          <div className="flex-none tablet:relative">
            <motion.button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={panel === "filters"}
              onClick={() => setPanel(panel === "filters" ? null : "filters")}
              whileTap={{ scale: 0.95 }}
              className={clsx("inline-flex h-12 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors", panel === "filters" || extra ? "bg-accent text-accent-ink" : "bg-chip text-ink hover:bg-pressed")}
            >
              <SlidersHorizontal className="size-4" strokeWidth={1.75} aria-hidden />
              Filters{extra ? <span className="tabular"><span aria-hidden>· </span>{extra}</span> : null}
            </motion.button>
            <Popsheet
              open={panel === "filters"}
              onClose={() => setPanel(null)}
              title="Filters"
              className="w-[min(520px,calc(100vw-80px))]!"
              footer={
                <>
                  <Button type="button" variant="ghost" className="h-11 px-4 text-[15px]" disabled={!extra} onClick={() => set({ status: [], types: [], said: [], roles: [] })}>Clear</Button>
                  <Button type="button" className="h-11 flex-1 text-[15px]" onClick={() => setPanel(null)}>
                    {shown.length ? `Show ${shown.length} ${shown.length === 1 ? "win" : "wins"}` : "No wins match"}
                  </Button>
                </>
              }
            >
              <div className="flex flex-col gap-5">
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
              </div>
            </Popsheet>
          </div>
        </div>

        <div className="-mt-2 flex items-center gap-2">
          <PeriodSelect value={f.period} onChange={(period) => set({ period })} />
          <DateJump label="Go to date" max={dayKey(new Date(now))} onPick={goToDate} />
          <span className="flex-1" />
          <LayoutSwitch value={layout} onChange={setLayout} />
        </div>

        <p aria-live="polite" className="sr-only">{filtered ? `${shown.length} of ${entries.length} wins match` : ""}</p>

        {(saved.length > 0 || filtered) && (
          <div className="flex flex-wrap items-center gap-2">
            {filtered && <span className="mr-1 text-[14px] font-semibold text-ink tabular">{shown.length} of {entries.length}</span>}
            {saved.map((s) => (
              <span key={s.id} className="inline-flex items-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent-ink">
                <button type="button" onClick={() => { setF(s.filter); if (s.layout) setLayout(s.layout === "board" && !features.boardView ? "list" : s.layout); }} className="flex items-center gap-1.5 py-2 pl-3 pr-1" title={describeFilter(s.filter)}>
                  <Bookmark className="size-3.5" fill="currentColor" aria-hidden /> {s.name}
                </button>
                <button type="button" aria-label={`Remove saved view ${s.name}`} onClick={() => savedFilters.remove(s.id)} className="mr-1 rounded-full p-1 hover:bg-accent/50"><X className="size-3.5" aria-hidden /></button>
              </span>
            ))}
            {active.map((x) => (
              <button key={x.key} type="button" onClick={x.off} aria-label={`Remove filter: ${x.label}`} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-accent pl-3 pr-2 text-[13px] font-semibold text-accent-ink transition-colors hover:bg-accent/70">
                {x.label} <X className="size-3.5" strokeWidth={2.25} aria-hidden />
              </button>
            ))}
            {filtered && !naming && (
              <>
                <button type="button" onClick={() => setNaming(true)} className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-accent px-3 py-1.5 text-[13px] font-semibold text-accent-strong hover:bg-accent-soft">
                  <Bookmark className="size-3.5" aria-hidden /> Save this view
                </button>
                <button type="button" onClick={() => setF(EMPTY_FILTER)} className="min-h-9 px-2 text-[13px] font-semibold text-ink-600 underline-offset-4 hover:underline">Clear all</button>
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
            <p className="font-semibold text-accent-ink">Your wins will appear here.</p>
            <Button type="button" className="mt-3 h-11" onClick={() => openWinForm()}>Add a win</Button>
          </div>
        ) : shown.length === 0 ? (
          <div className="rounded-[var(--radius-action)] bg-surface p-6 text-center">
            <p className="font-semibold text-ink">{f.q ? `No wins match "${f.q.trim()}".` : "No wins match these filters."}</p>
            <p className="mt-1 text-sm text-ink-600">Try fewer words, a longer date range or fewer filters.</p>
            <button type="button" onClick={() => setF(EMPTY_FILTER)} className="mt-2 text-sm font-semibold text-accent-strong hover:underline">Clear all</button>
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

const layouts: { id: Layout; label: string; Icon: typeof List }[] = [
  { id: "list", label: "List", Icon: List },
  { id: "proof", label: "Proof", Icon: BadgeCheck },
  { id: "board", label: "Board", Icon: Columns3 },
  { id: "calendar", label: "Calendar", Icon: CalendarDays },
].filter((l) => l.id !== "board" || features.boardView) as { id: Layout; label: string; Icon: typeof List }[];

/** List, Proof board or calendar (the old drag-and-drop board is behind a switch). A segmented control with a sliding pill. */
function LayoutSwitch({ value, onChange }: { value: Layout; onChange: (l: Layout) => void }) {
  return (
    <div role="radiogroup" aria-label="Layout" className="flex flex-none rounded-full bg-chip p-1">
      {layouts.map(({ id, label, Icon }) => {
        const on = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={label}
            title={label}
            onClick={() => onChange(id)}
            className={clsx("relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors", on ? "text-accent-ink" : "text-ink-600 hover:text-ink")}
          >
            {on && <motion.span layoutId="layout-pill" transition={spring} className="absolute inset-0 rounded-full bg-accent" aria-hidden />}
            <Icon className="relative size-4" strokeWidth={1.75} aria-hidden />
            <span className="relative hidden tablet:inline">{label}</span>
          </button>
        );
      })}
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

/** Date range as one compact pill, using the device's own list. */
function PeriodSelect({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <span className={clsx("relative inline-flex flex-none items-center rounded-full text-[14px] font-semibold transition-colors", value === "all" ? "bg-chip text-ink hover:bg-pressed" : "bg-accent text-accent-ink")}>
      <select aria-label="Date range" value={value} onChange={(e) => onChange(e.target.value as Period)} className="h-11 cursor-pointer appearance-none rounded-full bg-transparent pl-4 pr-9 [field-sizing:content]">
        {(Object.keys(periodLabel) as Period[]).map((p) => (
          <option key={p} value={p}>{periodLabel[p]}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4" strokeWidth={2} aria-hidden />
    </span>
  );
}

function ExportRow({ icon: Icon, label, hint, onClick, disabled }: { icon: typeof List; label: string; hint: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="group -mx-2 flex min-h-14 items-center gap-3 rounded-2xl px-2 text-left transition-colors hover:bg-accent-soft disabled:pointer-events-none disabled:opacity-50">
      <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent-soft text-accent-strong transition-colors group-hover:bg-page"><Icon className="size-5" strokeWidth={1.75} aria-hidden /></span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        <span className="text-[13px] text-ink-600">{hint}</span>
      </span>
    </button>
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
