/** Building blocks for the privacy policy and terms: a contents list and numbered sections with a plain-words summary. */

export type TocItem = { id: string; title: string };

export function Contents({ items }: { items: TocItem[] }) {
  return (
    <nav aria-label="On this page" className="toc">
      <p className="toc-title">On this page</p>
      <ol>
        {items.map((s) => (
          <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>
        ))}
      </ol>
    </nav>
  );
}

/** A numbered section. `short` is the one-line "In short" summary shown first, in plain words. */
export function Section({ n, id, title, short, children }: { n: number; id: string; title: string; short?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="legal-section">
      <h2 id={`${id}-h`}><span className="num">{n}.</span> {title}</h2>
      {short ? <p className="inshort"><strong>In short:</strong> {short}</p> : null}
      {children}
    </section>
  );
}
