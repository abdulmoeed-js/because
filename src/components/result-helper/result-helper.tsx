"use client";

import { track } from "@/lib/analytics";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { entryStore } from "@/lib/entry-store";
import { useRole } from "@/lib/role-packs";
import { buildResult, changeOptions, sizeOptions, whoOptions, type Who } from "@/lib/result-helper";
import type { Entry } from "@/lib/types";
import { spring } from "@/lib/motion";

const steps = ["Who did this help?", "What changed for them?", "How big was it?"] as const;

/**
 * Turns "needs a result" into a finished sentence in three taps or fewer.
 * Works through a queue so "Fix them all" can go entry by entry.
 */
export function ResultHelper({ queue, onClose }: { queue: Entry[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(0);
  const entry = queue[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function next(saved: boolean) {
    const total = done + (saved ? 1 : 0);
    setDone(total);
    if (index + 1 < queue.length) setIndex(index + 1);
    else {
      if (total > 1) toast(`${total} wins now say what changed. Your review just got easier.`);
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center tablet:items-center">
      <motion.button aria-label="Close" type="button" onClick={onClose} className="absolute inset-0 bg-accent-ink/30 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rh-title"
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={spring}
        className="relative w-full max-w-[560px] rounded-t-[28px] bg-page p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-[var(--shadow-float)] tablet:rounded-[28px] tablet:p-7"
      >
        <AnimatePresence mode="wait">{entry && <HelperFlow key={entry.id} entry={entry} position={queue.length > 1 ? `${index + 1} of ${queue.length}` : undefined} onDone={next} onClose={onClose} />}</AnimatePresence>
      </motion.div>
    </div>
  );
}

function HelperFlow({ entry, position, onDone, onClose }: { entry: Entry; position?: string; onDone: (saved: boolean) => void; onClose: () => void }) {
  const role = useRole();
  const [step, setStep] = useState(0);
  const [who, setWho] = useState<Who>();
  const [change, setChange] = useState<string>();
  const [own, setOwn] = useState("");
  const [size, setSize] = useState<string>();
  const [celebrate, setCelebrate] = useState(false);
  const firstRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    firstRef.current?.querySelector("button")?.focus();
  }, [step]);

  const changeText = own.trim() || change;
  const result = buildResult(who, changeText, size);
  const sentence = `Because I ${lower(entry.did)}, ${result || "…"}.`;

  function save(finalSize = size) {
    const r = buildResult(who, changeText, finalSize);
    if (!r) return;
    if (!entryStore.update(entry.id, { result: r })) return;
    track("result_added", { via: "helper" });
    setCelebrate(true);
    toast(pickCheer());
    setTimeout(() => onDone(true), 900);
  }

  return (
    <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={spring} className="relative flex flex-col gap-5">
      <div className="flex items-center gap-2">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} aria-label="Back" className="flex size-9 items-center justify-center rounded-full text-accent-strong hover:bg-accent-soft">
            <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        ) : (
          <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
            <Sparkles className="size-4" strokeWidth={1.75} aria-hidden />
          </span>
        )}
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {steps.map((_, i) => (
            <motion.span key={i} className="h-1.5 flex-1 rounded-full bg-accent-soft" animate={{ backgroundColor: i <= step ? "var(--color-accent-strong)" : "var(--color-accent-soft)" }} />
          ))}
        </div>
        {position && <span className="text-[13px] font-semibold text-ink-600 tabular">{position}</span>}
        <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-ink-600 hover:bg-chip">
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <div className="rounded-[var(--radius-action)] bg-accent-soft p-4">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-accent-strong">Your sentence</p>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p key={sentence} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={spring} dir="auto" className="mt-1 text-[17px] font-semibold leading-snug text-accent-ink">
            {sentence}
          </motion.p>
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={spring} className="flex flex-col gap-3">
          <h2 id="rh-title" className="text-[24px] font-bold leading-7">{steps[step]}</h2>
          <div ref={firstRef} className="flex flex-wrap gap-2" role="group" aria-label={steps[step]}>
            {step === 0 &&
              whoOptions(role.id).map((w) => (
                <Chip key={w.id} selected={who?.id === w.id} onClick={() => { setWho(w); setStep(1); }}>
                  {w.label}
                </Chip>
              ))}
            {step === 1 &&
              changeOptions.map((c) => (
                <Chip key={c} selected={change === c && !own} onClick={() => { setChange(c); setOwn(""); setStep(2); }}>
                  {c}
                </Chip>
              ))}
            {step === 2 &&
              sizeOptions.map((s) => (
                <Chip key={s} selected={size === s} onClick={() => { setSize(s); save(s); }}>
                  {s}
                </Chip>
              ))}
          </div>
          {step === 1 && (
            <form onSubmit={(e) => { e.preventDefault(); if (own.trim()) setStep(2); }} className="flex gap-2">
              <input value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or say it your way" aria-label="What changed, in your words" className="min-w-0 flex-1 rounded-full bg-chip px-4 py-2.5 text-[15px] placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent" />
              <Button type="submit" variant="secondary" className="h-11 px-4 text-[15px]" disabled={!own.trim()}>Next</Button>
            </form>
          )}
          {step === 2 && (
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button variant="ghost" onClick={() => onDone(false)} className="h-11 px-4 text-[15px]">Not now</Button>
              <Button onClick={() => save(undefined)} className="h-11">Save without size</Button>
            </div>
          )}
          {step < 2 && (
            <button type="button" onClick={() => onDone(false)} className="self-start text-[13px] font-semibold text-ink-600 hover:text-ink">
              Skip this one
            </button>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>{celebrate && <Burst />}</AnimatePresence>
    </motion.div>
  );
}

/** Small purple burst when a result lands. Transforms only, so reduced motion turns it off. */
export function Burst() {
  const dots = Array.from({ length: 14 }, (_, i) => i);
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      {dots.map((i) => {
        const a = (i / dots.length) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute size-2.5 rounded-full"
            style={{ backgroundColor: i % 3 === 0 ? "var(--color-accent-strong)" : i % 3 === 1 ? "var(--color-accent)" : "var(--color-accent-ink)" }}
            initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
            animate={{ x: Math.cos(a) * 140, y: Math.sin(a) * 110, scale: 1, opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}

const lower = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const cheers = ["Saved. That makes your win stronger.", "Saved. Your next review just got easier.", "Saved. Now your win says why it mattered."];
const pickCheer = () => cheers[Math.floor(Math.random() * cheers.length)];
