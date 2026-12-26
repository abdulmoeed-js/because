"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authEnabled, supabaseBrowser } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { track } from "@/lib/analytics";
import { fadeUp, spring } from "@/lib/motion";
import { features } from "@/lib/features";

const WELCOMED = "because.welcomed.v1";
const RESEND_AFTER = 30;

/** Where to go once signed in: the welcome step the first time on this device, else where they came from. */
const afterSignIn = (next: string) => (window.localStorage.getItem(WELCOMED) ? next : `/welcome?next=${encodeURIComponent(next)}`);

/**
 * Sign in or sign up in one flow: an emailed 6-digit code (the email also has a link), plus Google when features.googleSignIn is on.
 * Phone sign-in is a Pro feature and comes later.
 */
export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const auth = useAuth();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("error") === "link" ? "That link has expired or was already used. Ask for a new code below." : "");
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  // Already signed in (for example after the email link opened this tab): move on.
  useEffect(() => {
    if (auth.status === "in") router.replace(afterSignIn(next));
  }, [auth.status, next, router]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!authEnabled) {
    return (
      <Card className="flex flex-col gap-4 bg-white! p-6">
        <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.015em]">Accounts open soon</h1>
        <p className="text-[15px] text-ink-600">Everything you log is saved on this device for now. When accounts open you can back it up with one tap.</p>
        <Link href="/" className="inline-flex h-12 items-center justify-center rounded-full bg-accent px-5 font-semibold text-accent-ink">Back to my log</Link>
      </Card>
    );
  }

  const redirectTo = (path: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(path)}`;

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("That email doesn't look right. Check it and try again.");
      return;
    }
    setBusy(true);
    setError("");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: clean,
      options: { shouldCreateUser: true, emailRedirectTo: redirectTo(afterSignIn(next)) },
    });
    setBusy(false);
    if (error) {
      setError(error.status === 429 ? "Too many codes asked for. Wait a minute and try again." : "We couldn't send the code. Try again in a moment.");
      return;
    }
    setEmail(clean);
    setStep("code");
    setWait(RESEND_AFTER);
    track("signin_started", { method: "email" });
    toast("Code sent. Check your inbox.");
    setTimeout(() => codeRef.current?.focus(), 50);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length < 6) {
      setError("Enter the code from the email.");
      return;
    }
    setBusy(true);
    setError("");
    const { error } = await supabaseBrowser().auth.verifyOtp({ email, token, type: "email" });
    setBusy(false);
    if (error) {
      setError("That code didn't work. Check it, or ask for a new one.");
      return;
    }
    track("signin_done", { method: "email" });
    toast.success("You're in. Backing up your record now.");
  }

  async function google() {
    setBusy(true);
    track("signin_started", { method: "google" });
    const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo(afterSignIn(next)) } });
    if (error) {
      setBusy(false);
      setError("Google sign-in isn't available right now. Use your email instead.");
    }
  }

  return (
    <motion.div variants={fadeUp} initial="hidden" animate="show" transition={spring} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] font-bold leading-[38px] tracking-[-0.015em]">Keep your record safe</h1>
        <p className="text-[17px] leading-6 text-ink-600">Sign in to back up your log, use it on your other devices, and get a weekly reminder by email if you want one.</p>
      </div>

      <Card className="flex flex-col gap-4 bg-white! p-5 shadow-[var(--shadow-float)] tablet:p-6">
        <AnimatePresence mode="wait" initial={false}>
          {step === "email" ? (
            <motion.div key="email" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={spring} className="flex flex-col gap-4">
              {features.googleSignIn && (
                <>
                  <Button type="button" variant="secondary" size="lg" onClick={google} disabled={busy} className="w-full">
                    <GoogleMark /> Continue with Google
                  </Button>
                  <div className="flex items-center gap-3 text-[13px] text-ink-600" aria-hidden>
                    <span className="h-px flex-1 bg-pressed" /> or <span className="h-px flex-1 bg-pressed" />
                  </div>
                </>
              )}
              <form onSubmit={sendCode} className="flex flex-col gap-3" noValidate>
                <label htmlFor="signin-email" className="text-[13px] font-semibold text-ink-600">Email</label>
                <input
                  id="signin-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "signin-error" : undefined}
                  className="h-14 rounded-full bg-chip px-5 text-[17px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <Button type="submit" size="lg" disabled={busy || !email.trim()} className="w-full">
                  <Mail className="size-5" strokeWidth={1.75} aria-hidden /> {busy ? "Sending…" : "Email me a code"}
                </Button>
              </form>
            </motion.div>
          ) : (
            <motion.form key="code" onSubmit={verify} noValidate initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={spring} className="flex flex-col gap-3">
              <button type="button" onClick={() => { setStep("email"); setCode(""); setError(""); }} className="inline-flex w-fit items-center gap-1 rounded-full text-[13px] font-semibold text-accent-strong hover:underline">
                <ArrowLeft className="size-4" aria-hidden /> Use a different email
              </button>
              <p className="text-[15px] text-ink-600">We sent a code to <strong className="text-ink">{email}</strong>. You can also tap the link in that email.</p>
              <label htmlFor="signin-code" className="text-[13px] font-semibold text-ink-600">Code</label>
              <input
                ref={codeRef}
                id="signin-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={10}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "signin-error" : undefined}
                className="h-14 rounded-full bg-chip px-5 text-center text-[24px] font-bold tracking-[0.3em] text-ink tabular placeholder:font-normal placeholder:tracking-[0.3em] placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <Button type="submit" size="lg" disabled={busy || code.length < 6} className="w-full">
                {busy ? "Checking…" : "Sign in"}
              </Button>
              <button type="button" onClick={() => sendCode()} disabled={busy || wait > 0} className="text-[13px] font-semibold text-accent-strong disabled:text-ink-600">
                {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.p id="signin-error" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[16px] bg-danger/10 px-4 py-3 text-[15px] font-medium text-danger">
              {error}
            </motion.p>
          )}
        </AnimatePresence>
      </Card>

      <ul className="flex flex-col gap-2 text-[15px] text-ink-600">
        <li className="flex items-start gap-2"><Lock className="mt-0.5 size-4 shrink-0 text-accent-strong" strokeWidth={1.75} aria-hidden /> Your log is private to you. We never share it with an employer, manager or team.</li>
        <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent-strong" strokeWidth={1.75} aria-hidden /> We only use your email to sign you in and send reminders you turned on.</li>
      </ul>
      <p className="text-center text-[15px] text-ink-600">
        By continuing you agree to the <Link href="/terms" className="font-semibold text-accent-strong underline">terms</Link> and <Link href="/privacy" className="font-semibold text-accent-strong underline">privacy policy</Link>.
        <br />
        <Link href="/" className="mt-2 inline-block font-semibold text-ink-600 underline">Not now, keep using this device only</Link>
      </p>
    </motion.div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  );
}
