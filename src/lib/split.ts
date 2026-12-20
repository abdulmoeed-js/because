/**
 * Multi-entry quick capture. Finds separate wins in one pasted or typed block:
 * new lines, bullets ("-", "*", "•"), numbered lists ("1.", "2)"), semicolons, or
 * sentences when each one reads as its own win. Returns [] when it looks like one win.
 */
const BULLET = /^\s*(?:[-*•·▪◦]|\d{1,2}[.)])\s+/;

const clean = (s: string) =>
  s
    .replace(BULLET, "")
    .replace(/^(?:and|also|then)\s+/i, "")
    .replace(/[\s.;,]+$/, "")
    .trim();

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function splitWins(text: string): string[] {
  const t = text.trim();
  if (!t) return [];
  let parts: string[] = [];
  if (/\n/.test(t)) parts = t.split(/\n+/);
  else if (/;/.test(t)) parts = t.split(/;+/);
  else if (/(?:^|\s)(?:[-*•]|\d{1,2}[.)])\s+\S/.test(t) && (t.match(/(?:^|\s)(?:[-*•]|\d{1,2}[.)])\s+/g)?.length ?? 0) >= 2)
    parts = t.split(/\s(?=(?:[-*•]|\d{1,2}[.)])\s+)/);
  else if (/[.!?]\s+[A-Z]/.test(t)) parts = t.split(/(?<=[.!?])\s+(?=[A-Z])/);
  const wins = parts.map(clean).filter((p) => words(p) >= 2).map(cap);
  if (wins.length < 2) return [];
  return wins.slice(0, 10);
}
