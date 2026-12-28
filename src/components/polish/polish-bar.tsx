"use client";

import Link from "next/link";

import { track } from "@/lib/analytics";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Languages, Loader2, Sparkles, Wand2 } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { aiUsage, FREE_WEEKLY, useAiUsedThisWeek } from "@/lib/ai-usage";
import { becauseSentence, hasUrdu, templatePolish, type Polished, type PolishSource } from "@/lib/polish";
import { useRole } from "@/lib/role-packs";
import { pop, spring } from "@/lib/motion";

type Suggestion = Polished & { source: PolishSource };

const same = (a: Polished, b: Polished) => a.did.trim() === b.did.trim() && a.result.trim() === b.result.trim();

/**
 * "Fix my English" under the two log fields. Shows the cleaned-up Because sentence and lets the
 * person take it or keep their own words. AI never saves anything on its own.
 */
export function PolishBar({ did, result, onApply, className, children }: Polished & { onApply: (p: Polished) => void; className?: string; children?: React.ReactNode }) {
  const role = useRole();
  const used = useAiUsedThisWeek();
  const left = Math.max(0, FREE_WEEKLY - used);
  const capped = left === 0;
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const urdu = hasUrdu(did) || hasUrdu(result);
  const empty = !did.trim();

  async function run() {
    if (busy) return;
    if (empty) {
      toast("Write what you did first, in any words. Then I'll tidy it up.");
      return;
    }
    const input = { did, result };
    if (capped) return show({ ...templatePolish(input), source: "template" }, input);
    setBusy(true);
    try {
      const res = await fetch("/api/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, role: role.id }),
      });
      if (res.status === 429) {
        toast("Lots of fixes in a row. Here is a quick tidy-up instead.");
        return show({ ...templatePolish(input), source: "template" }, input);
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as Suggestion & { usage?: { inputTokens: number; outputTokens: number } };
      if (data.source === "ai" && data.usage) aiUsage.record(data.usage.inputTokens, data.usage.outputTokens);
      show({ did: data.did, result: data.result, source: data.source }, input);
    } catch {
      show({ ...templatePolish(input), source: "template" }, input);
    } finally {
      setBusy(false);
    }
  }

  function show(s: Suggestion, input: Polished) {
    if (same(s, input)) {
      toast("Reads well already. Nothing to fix.");
      return;
    }
    setSuggestion(s);
  }

  function apply() {
    if (!suggestion) return;
    onApply({ did: suggestion.did, result: suggestion.result });
    track("polish_used", { source: suggestion.source, urdu });
    setSuggestion(null);
    toast(suggestion.source === "ai" ? "Polished. Your words, only clearer." : "Tidied up.");
  }

  return (
    <div className={clsx("flex flex-col gap-2", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <motion.button
          type="button"
          onClick={run}
          aria-disabled={busy}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={spring}
          className="relative inline-flex min-h-11 items-center gap-1.5 overflow-hidden rounded-full bg-page px-3.5 text-[15px] font-semibold text-ink ring-[1.5px] ring-inset ring-outline transition-colors hover:bg-accent-soft"
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : capped ? <Wand2 className="size-4" strokeWidth={1.75} aria-hidden /> : <Sparkles className="size-4" strokeWidth={1.75} aria-hidden />}
          {busy ? "Fixing…" : capped ? "Quick tidy-up" : "Fix my English"}
          <span className="sr-only"> (English, Urdu or Roman Urdu)</span>
          {busy && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent"
              initial={{ x: "-120%" }}
              animate={{ x: "220%" }}
              transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
            />
          )}
        </motion.button>
        {children}
        <span className={clsx("text-[13px] text-ink-600 tabular", !capped && used === 0 && "hidden desktop:inline")}>
          {capped ? "10 AI fixes used this week. You get 10 more next week." : used > 0 ? `${left} of ${FREE_WEEKLY} free left this week` : "Write in English, Urdu or Roman Urdu"}
        </span>
        <AnimatePresence>
          {urdu && !capped && (
            <motion.span key="urdu" variants={pop} initial="hidden" animate="show" exit={{ opacity: 0, scale: 0.9 }} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-[13px] font-semibold text-accent-strong">
              <Languages className="size-3.5" strokeWidth={1.75} aria-hidden /> Urdu → English
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {suggestion && (
          <motion.div
            key="suggestion"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            transition={spring}
            className="overflow-hidden"
          >
            <div role="status" className="flex flex-col gap-3 rounded-[18px] border-[1.5px] border-accent bg-accent-soft p-3.5">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-accent-strong">
                <Sparkles className="size-3.5" strokeWidth={2} aria-hidden /> {suggestion.source === "ai" ? "Suggested" : "Tidied up"}
              </p>
              <p dir="auto" className="text-[17px] font-semibold leading-snug text-accent-ink">{becauseSentence(suggestion)}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" className="h-11 px-4 text-[15px]" onClick={apply}>Use this</Button>
                <Button type="button" variant="ghost" className="h-11 px-4 text-[15px]" onClick={() => setSuggestion(null)}>Keep mine</Button>
              </div>
              {suggestion.source === "ai" && (
                <p className="text-[15px] leading-snug text-accent-ink/80">
                  Written by AI (Claude, by Anthropic). Only these two lines and your role were sent. They aren&apos;t stored by us or used to train AI.{" "}
                  <Link href="/privacy#ai" className="font-semibold text-accent-strong underline underline-offset-2">How it works</Link>
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
