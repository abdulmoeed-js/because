import clsx from "clsx";
import { Star } from "lucide-react";
import { ProofSummary } from "@/components/log/entry-row";
import { backedUp } from "@/lib/insights";
import { becauseSentence } from "@/lib/polish";
import type { Entry } from "@/lib/types";
import { workDate, workDay } from "@/lib/work-time";

/** A short, readable list of the person's best told wins. A star marks the ones they picked in a weekly review. */
export function BestWinList({ wins, starred, brief = false }: { wins: Entry[]; starred: Set<string>; /** Two lines a win and a short proof note, for the main view of You. */ brief?: boolean }) {
  return (
    <ul className="flex flex-col gap-2">
      {wins.map((e) => (
        <li key={e.id} className={clsx("flex flex-col gap-1 rounded-[18px] bg-page", brief ? "px-3.5 py-2.5" : "p-3.5")}>
          <p dir="auto" className={clsx("text-[16px] font-semibold leading-snug text-ink", brief && "line-clamp-2")}>{becauseSentence(e)}</p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-ink-600">
            {starred.has(e.id) && <span className="inline-flex items-center gap-1 font-semibold text-accent-strong"><Star className="size-3.5" fill="currentColor" aria-hidden /> Your top win ·</span>}
            <time dateTime={workDay(e)}>{workDate(e).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}</time>
            {brief && backedUp(e) && <span>· With proof</span>}
          </p>
          {!brief && <ProofSummary entry={e} />}
        </li>
      ))}
    </ul>
  );
}
