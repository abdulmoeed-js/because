import { Star } from "lucide-react";
import { ProofSummary } from "@/components/log/entry-row";
import { becauseSentence } from "@/lib/polish";
import type { Entry } from "@/lib/types";
import { workDate, workDay } from "@/lib/work-time";

/** A short, readable list of the person's best told wins. A star marks the ones they picked in a Friday recap. */
export function BestWinList({ wins, starred }: { wins: Entry[]; starred: Set<string> }) {
  return (
    <ul className="flex flex-col gap-2">
      {wins.map((e) => (
        <li key={e.id} className="flex flex-col gap-1 rounded-[18px] bg-page p-3.5">
          <p dir="auto" className="text-[16px] font-semibold leading-snug text-ink">{becauseSentence(e)}</p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-600">
            {starred.has(e.id) && <span className="inline-flex items-center gap-1 font-semibold text-accent-strong"><Star className="size-3.5" fill="currentColor" aria-hidden /> Your top win ·</span>}
            <time dateTime={workDay(e)}>{workDate(e).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}</time>
          </p>
          <ProofSummary entry={e} />
        </li>
      ))}
    </ul>
  );
}
