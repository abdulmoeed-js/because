"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, IconRing } from "@/components/ui/card";
import { Chip, Tag } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Wordmark } from "@/components/shell/app-shell";
import { cheer } from "@/lib/cheer";
import { fadeUp, listStagger } from "@/lib/motion";

type Entry = { id: string; day: string; did: string; result: string; tag?: string };

/** Slice 0 preview of the one-line log, using local state only. Data wiring lands in slice 2. */
const starter: Entry[] = [
  { id: "1", day: "Thu", did: "Flagged vendor delay early", result: "Launch date held", tag: "Prevented" },
  { id: "2", day: "Wed", did: "Ran 3 design reviews", result: "12 this quarter", tag: "How often" },
];

const proofChips = ["Link", "Quote", "Screenshot", "Count"];

export function LogHome() {
  const [did, setDid] = useState("");
  const [result, setResult] = useState("");
  const [proof, setProof] = useState<string[]>([]);
  const [entries, setEntries] = useState<Entry[]>(starter);
  const didRef = useRef<HTMLInputElement>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) {
      didRef.current?.focus();
      return;
    }
    const day = new Date().toLocaleDateString("en", { weekday: "short" });
    setEntries((list) => [
      { id: crypto.randomUUID(), day, did: did.trim(), result: result.trim() || "Needs a result", tag: proof[0] },
      ...list,
    ]);
    cheer.saved(Boolean(result.trim()));
    setDid("");
    setResult("");
    setProof([]);
    didRef.current?.focus();
  }

  return (
    <div className="grid gap-8 desktop:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] desktop:gap-12">
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between tablet:hidden">
          <Wordmark />
          <span className="rounded-full bg-chip px-3.5 py-2 text-[13px] text-ink-600 tabular">{entries.length} wins this week</span>
        </div>
        <h1 className="text-[32px] font-bold leading-[38px] tracking-[-0.015em]">What did you do?</h1>

        <form onSubmit={save} className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3">
            <Field ref={didRef} label="I did" placeholder="Rebuilt the intake form" value={did} onChange={(e) => setDid(e.target.value)} />
            <div className="h-px bg-line" />
            <Field label="So that" placeholder="Sales could launch two weeks early" value={result} onChange={(e) => setResult(e.target.value)} />
            <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label="Add proof">
              {proofChips.map((c) => {
                const on = proof.includes(c);
                return (
                  <Chip key={c} selected={on} onClick={() => setProof((p) => (on ? p.filter((x) => x !== c) : [...p, c]))}>
                    {on ? <Check className="size-4" strokeWidth={1.75} aria-hidden /> : "+"} {c}
                  </Chip>
                );
              })}
            </div>
          </Card>
          <Button type="submit" size="lg">Save win</Button>
          <p className="-mt-1 flex items-center justify-center gap-1.5 text-[13px] text-ink-600">
            <Lock className="size-3.5" strokeWidth={1.75} aria-hidden /> Private to you. Your employer can&apos;t see this.
          </p>
        </form>
      </section>

      <section aria-labelledby="this-week" className="flex flex-col gap-1">
        <h2 id="this-week" className="text-[15px] text-ink-600 desktop:pt-14">This week</h2>
        <motion.ul variants={listStagger} initial="hidden" animate="show" className="flex flex-col">
          <AnimatePresence initial={false}>
            {entries.map((e) => (
              <motion.li key={e.id} layout variants={fadeUp} initial="hidden" animate="show" exit="exit" className="flex min-h-[68px] items-center gap-3">
                <IconRing>{e.day}</IconRing>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-semibold">{e.did}</span>
                  <span className={e.result === "Needs a result" ? "text-sm text-warning-ink" : "text-sm text-ink-600"}>{e.result}</span>
                </div>
                {e.tag && <Tag>{e.tag}</Tag>}
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </section>
    </div>
  );
}
