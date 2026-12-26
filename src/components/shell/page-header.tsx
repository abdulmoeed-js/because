import clsx from "clsx";

/** The same header on every screen: title, a one-line summary and optional actions on the right. */
export function PageHeader({
  title,
  eyebrow,
  summary,
  actions,
}: {
  title: React.ReactNode;
  /** Small line above the title, e.g. the date. */
  eyebrow?: React.ReactNode;
  summary?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div className={clsx("min-w-0", actions && "flex-[1_1_190px]")}>
        {eyebrow && <p className="mb-0.5 text-[15px] font-semibold text-accent-strong">{eyebrow}</p>}
        <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.015em] tablet:text-[32px] tablet:leading-[38px]">{title}</h1>
        {summary && <div className="mt-1 text-[15px] text-ink-600">{summary}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
