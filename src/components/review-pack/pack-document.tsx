import { kindLine, type ReviewPack } from "@/lib/review-pack";

/** Wins everyone can see before the Pro part starts. */
const FREE_WINS = 3;

/** The finished pack, as it prints. Without `full`, everything after the first wins is blurred behind `lock`. */
export function PackDocument({ title, pack, full, lock }: { title: string; pack: ReviewPack; full: boolean; lock: React.ReactNode }) {
  const shown = full ? pack.wins : pack.wins.slice(0, FREE_WINS);
  return (
    <article aria-label={title} className="flex flex-col gap-6 rounded-[var(--radius-card)] bg-page p-5 shadow-[0_0_0_1px_var(--color-line),0_12px_32px_rgba(75,42,156,0.10)] tablet:p-8 print:gap-4 print:rounded-none print:p-0 print:shadow-none">
      <header className="flex flex-col gap-3">
        <h2 className="text-[24px] font-bold leading-tight tracking-[-0.015em] text-ink">{title}</h2>
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          {pack.stats.filter((s) => s.n > 0).map((s) => (
            <div key={s.label} className="flex flex-row-reverse items-baseline gap-1.5">
              <dt className="text-[14px] text-ink-600">{s.label}</dt>
              <dd className="text-[20px] font-bold tabular text-accent-strong">{s.n}</dd>
            </div>
          ))}
        </dl>
      </header>
      <Section title="My wins"><Wins wins={shown} /></Section>
      {full ? (
        <Rest pack={pack} />
      ) : (
        <div className="relative min-h-[380px] overflow-hidden print:hidden">
          <div aria-hidden inert className="pointer-events-none flex select-none flex-col gap-6 blur-[6px]">
            {pack.wins.length > FREE_WINS && <Wins wins={pack.wins.slice(FREE_WINS)} from={FREE_WINS} />}
            <Rest pack={pack} />
          </div>
          <div className="absolute inset-0 flex items-start justify-center p-2 tablet:p-6">{lock}</div>
        </div>
      )}
      <p className="hidden text-[12px] text-ink-600 print:block">Made with Because, from my own record.</p>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="border-b border-line pb-1.5 text-[17px] font-bold text-ink break-after-avoid">{title}</h3>
      {children}
    </section>
  );
}

function Wins({ wins, from = 0 }: { wins: ReviewPack["wins"]; from?: number }) {
  return (
    <ol start={from + 1} className="flex flex-col gap-3.5">
      {wins.map((w, i) => (
        <li key={w.id} className="flex gap-3 break-inside-avoid">
          <span className="w-6 flex-none text-[16px] font-bold tabular text-accent-strong">{from + i + 1}</span>
          <div className="min-w-0">
            <p dir="auto" className="text-[16px] font-semibold leading-snug text-ink">{w.text}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] text-ink-600">
              {w.date}
              {w.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent-strong underline underline-offset-2">{l.label}</a>)}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** What people said, kinds of impact and numbers. A section with nothing in it is left out. */
function Rest({ pack }: { pack: ReviewPack }) {
  return (
    <>
      {pack.quotes.length > 0 && (
        <Section title="What people said">
          <ul className="flex flex-col gap-2.5">
            {pack.quotes.map((q, i) => (
              <li key={i} className="break-inside-avoid border-l-[3px] border-accent pl-3 text-[15px] leading-snug text-ink"><q dir="auto" className="italic">{q.text}</q> <span className="text-[13px] font-semibold text-ink-600">{q.who}</span></li>
            ))}
          </ul>
        </Section>
      )}
      {pack.kinds.length > 0 && (
        <Section title="Kinds of impact">
          <ul className="flex flex-col gap-1.5 text-[15px] text-ink">
            {pack.kinds.map((k) => <li key={k.type}><b className="font-semibold">{k.label}</b> <span className="text-ink-600">{kindLine(k)}</span></li>)}
          </ul>
        </Section>
      )}
      {pack.numbers.length > 0 && (
        <Section title="By the numbers">
          <ul className="flex flex-col gap-1.5 text-[15px] text-ink">
            {pack.numbers.map((n) => <li key={n.label}><b className="font-semibold tabular">{n.n}</b> {n.label.toLowerCase()}</li>)}
          </ul>
        </Section>
      )}
    </>
  );
}
