"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lock } from "lucide-react";
import { toast } from "sonner";
import { Suggestions } from "@/components/log/suggestions";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { noteVisit } from "@/lib/activation";
import { track } from "@/lib/analytics";
import { useAuth } from "@/lib/auth";
import { entryStore } from "@/lib/entry-store";
import { spring } from "@/lib/motion";
import { becauseSentence } from "@/lib/polish";
import { DEFAULT_REMINDER, emailOn, setReminder, useReminder } from "@/lib/recap-store";
import { rolePacks, roleStore, suggestFor, useRole, type RoleId } from "@/lib/role-packs";
import { safeNext } from "@/lib/safe-next";
import { useSyncStatus } from "@/lib/sync";
import type { Entry } from "@/lib/types";

const WELCOMED = "because.welcomed.v1";
const STEPS = 3;
const roles = [...rolePacks.filter((p) => p.id !== "general").map((p) => ({ id: p.id, label: p.label })), { id: "general" as RoleId, label: "Something else" }];

/**
 * First run after sign-up, one question per screen: your work, your first win, a Friday reminder. Every step can be skipped.
 * Someone who already has wins isn't asked for a first one, and someone who gets the email isn't asked again.
 */
export function WelcomeFlow() {
  const router = useRouter();
  const auth = useAuth();
  const role = useRole();
  const reminder = useReminder();
  const sync = useSyncStatus();
  const [step, setStep] = useState(1);
  const [picked, setPicked] = useState<RoleId | null>(null);
  const [did, setDid] = useState("");
  const [result, setResult] = useState("");
  const [focus, setFocus] = useState<"did" | "result">("did");
  const [win, setWin] = useState<Entry | null>(null);
  const didRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => noteVisit(), []);
  useEffect(() => {
    if (auth.status === "out") router.replace("/signin");
  }, [auth.status, router]);

  function show(n: number) {
    setStep(n);
    window.scrollTo({ top: 0 });
  }

  function finish(remind: boolean) {
    if (remind) setReminder({ ...DEFAULT_REMINDER, email: true, emailAt: new Date().toISOString() });
    try {
      window.localStorage.setItem(WELCOMED, new Date().toISOString());
    } catch {
      // Storage full: nobody should be stuck on Welcome for that.
    }
    track("welcome_done", { role_set: role.id !== "general", email_reminder: remind || emailOn(reminder) });
    if (remind) toast(auth.status === "off" ? "Done. Your reminder starts once accounts open." : "Done. We'll remind you on Fridays at 4:00 PM.");
    const next = safeNext(new URLSearchParams(window.location.search).get("next"));
    router.push(next === "/welcome" ? "/" : next);
  }

  const afterWin = () => (emailOn(reminder) ? finish(false) : show(3));

  function afterWork(work: RoleId | null) {
    if (work) roleStore.set(work);
    if (entryStore.list().length) afterWin();
    else show(2);
  }

  function saveWin(e: React.FormEvent) {
    e.preventDefault();
    if (!did.trim()) {
      didRef.current?.focus();
      toast("Write what you did first. One line is enough.");
      return;
    }
    const saved = entryStore.add({ did, result, proofHints: [] });
    if (!saved) return;
    setWin(saved);
    track("entry_saved", { has_result: Boolean(result.trim()), has_proof: false, source: "welcome" });
    afterWin();
  }

  const title = "text-[28px] font-bold leading-[34px] tracking-[-0.015em] text-ink outline-none tablet:text-[32px] tablet:leading-[38px]";
  const h1 = (text: string) => <h1 ref={heading} tabIndex={-1} className={title}>{text}</h1>;

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col gap-5 tablet:min-h-[560px]">
      <div role="img" aria-label={`Step ${step} of ${STEPS}`} className="flex gap-1.5">
        {Array.from({ length: STEPS }, (_, i) => (
          <motion.span key={i} className="h-1.5 flex-1 rounded-full" initial={false} animate={{ backgroundColor: i < step ? "#4B2A9C" : "#E2D8FF" }} transition={spring} />
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false} onExitComplete={() => heading.current?.focus({ preventScroll: true })}>
        <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24, transition: { duration: 0.12 } }} transition={spring} className="flex flex-1 flex-col gap-5">
          {step === 1 && (
            <>
              <div className="flex flex-col gap-1.5">
                {h1("What kind of work do you do?")}
                <p className="text-[17px] text-ink-600">We use it to suggest words when you write.</p>
                {sync.pulled ? <p className="text-[15px] font-semibold text-accent-strong">We brought your record over from your account.</p> : null}
              </div>
              <div role="group" aria-label="Your work" className="flex flex-wrap gap-2">
                {roles.map((r) => <Chip key={r.id} selected={r.id === picked} onClick={() => setPicked(r.id === picked ? null : r.id)}>{r.label}</Chip>)}
              </div>
              <div className="mt-auto flex flex-col gap-1.5">
                <Button type="button" className="w-full" disabled={!picked} onClick={() => afterWork(picked)}>Next</Button>
                <Button type="button" variant="link" className="w-full" onClick={() => afterWork(null)}>Skip</Button>
                <p className="flex items-center justify-center gap-1.5 text-[15px] text-ink-600"><Lock className="size-3.5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> Private. Never shared with your employer.</p>
              </div>
            </>
          )}
          {step === 2 && (
            <form onSubmit={saveWin} className="flex flex-1 flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                {h1("What did you get done this week?")}
                <p className="text-[17px] text-ink-600">One line is enough. Tap an idea to start.</p>
              </div>
              <div className="flex flex-col gap-3 rounded-[var(--radius-action)] bg-page p-4 shadow-[0_0_0_1.5px_var(--color-line)] transition-shadow focus-within:shadow-[0_0_0_2px_var(--color-accent)]">
                <Field ref={didRef} id="first-did" label="I did" placeholder="e.g. Set up the new tracker" value={did} autoComplete="off" enterKeyHint="next" onFocus={() => setFocus("did")} onChange={(e) => setDid(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); resultRef.current?.focus(); } }} />
                {focus === "did" && <Suggestions label="Ideas for what you did" items={suggestFor(role.did, did, 5)} onPick={(s) => { setDid(s); track("suggestion_used", { field: "did" }); didRef.current?.focus(); }} />}
                <div className="h-px bg-line" />
                <Field ref={resultRef} id="first-result" label="So that (optional)" placeholder="e.g. Nothing got missed" value={result} autoComplete="off" enterKeyHint="done" onFocus={() => setFocus("result")} onChange={(e) => setResult(e.target.value)} />
                {focus === "result" && <Suggestions label="Ideas for what changed" items={suggestFor(role.result, result, 5)} onPick={(s) => { setResult(s); track("suggestion_used", { field: "result" }); resultRef.current?.focus(); }} />}
              </div>
              <div className="mt-auto flex flex-col gap-1.5">
                <Button type="submit" className="w-full">Save my first win</Button>
                <Button type="button" variant="link" className="w-full" onClick={afterWin}>Later</Button>
              </div>
            </form>
          )}
          {step === 3 && (
            <>
              {win && (
                <div className="flex flex-col gap-1 rounded-[var(--radius-action)] bg-surface p-4">
                  <p className="flex items-center gap-1.5 text-[15px] font-semibold text-accent-strong"><Check className="size-4" strokeWidth={2.25} aria-hidden /> Saved to your record</p>
                  <p dir="auto" className="text-[17px] font-bold leading-snug text-ink">{becauseSentence(win)}</p>
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                {h1("Want a reminder on Friday?")}
                <p className="text-[17px] text-ink-600">One email a week, at 4:00 PM. You can change it or stop it any time.{auth.status === "off" && " It starts once accounts open."}</p>
              </div>
              <div className="mt-auto flex flex-col gap-1.5">
                <Button type="button" className="w-full" onClick={() => finish(true)}>Yes, remind me on Fridays</Button>
                <Button type="button" variant="link" className="w-full" onClick={() => finish(false)}>No thanks</Button>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
