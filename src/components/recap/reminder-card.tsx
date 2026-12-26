"use client";

import { track } from "@/lib/analytics";
import { motion } from "motion/react";
import { Bell, Lock, Mail, MessageCircle, Smartphone } from "lucide-react";
import clsx from "clsx";
import { toast } from "sonner";
import { Card, IconRing } from "@/components/ui/card";
import { DAYS, emailOn, setReminder, useReminder, type Reminder } from "@/lib/recap-store";
import { spring } from "@/lib/motion";
import { useAuth } from "@/lib/auth";

/** Pick when the recap reminder comes. Email and push are Free; SMS and WhatsApp are Pro (opt-in, STOP to unsubscribe). */
export function ReminderCard() {
  const r = useReminder();
  const auth = useAuth();
  const email = emailOn(r);
  const emailNote =
    auth.status === "in" ? `To ${auth.email}` : auth.status === "off" ? "Starts once accounts open" : "Sign in to get it by email";
  const save = (patch: Partial<Reminder>, msg?: string) => {
    const next = { ...r, ...patch };
    setReminder(next);
    track("reminder_changed", { day: next.day, email: emailOn(next), push: next.push });
    if (msg) toast(msg);
  };
  const dayLabel = DAYS.find((d) => d.day === r.day)?.label ?? "Fri";

  return (
    <Card className="flex h-fit flex-col gap-4">
      <div className="flex items-center gap-3">
        <IconRing><Bell className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
        <div>
          <h2 className="text-[17px] font-bold text-ink">Your reminder</h2>
          <p className="text-[13px] text-ink-600 tabular">{dayLabel} at {fmt(r.time)}</p>
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-semibold text-ink-600">Day</legend>
        <div className="grid grid-cols-7 gap-1">
          {DAYS.map((d) => {
            const on = d.day === r.day;
            return (
              <motion.button
                key={d.day}
                type="button"
                aria-pressed={on}
                whileTap={{ scale: 0.92 }}
                transition={spring}
                onClick={() => save({ day: d.day }, `Review moved to ${d.label}.`)}
                className={clsx("h-10 rounded-full text-[13px] font-semibold transition-colors", on ? "bg-accent text-accent-ink" : "bg-chip text-ink-600 hover:bg-accent-soft")}
              >
                {d.label}
              </motion.button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex items-center justify-between gap-3 text-[13px] font-semibold text-ink-600">
        Time
        <input type="time" value={r.time} onChange={(e) => e.target.value && save({ time: e.target.value })} className="h-10 rounded-full bg-chip px-4 text-[15px] font-semibold text-ink tabular focus:outline-none focus:ring-2 focus:ring-accent" />
      </label>

      <div className="flex flex-col gap-2">
        <p className="text-[13px] font-semibold text-ink-600">Remind me by</p>
        <Channel icon={<Mail className="size-4" strokeWidth={1.75} aria-hidden />} label="Email" note={emailNote} on={email} onToggle={() => save(email ? { email: false, emailAt: undefined } : { email: true, emailAt: new Date().toISOString() })} />
        <Channel icon={<Smartphone className="size-4" strokeWidth={1.75} aria-hidden />} label="Push notification" note="Coming soon. We'll save your choice" on={r.push} onToggle={() => save({ push: !r.push })} />
        <Channel icon={<MessageCircle className="size-4" strokeWidth={1.75} aria-hidden />} label="SMS and WhatsApp" pro />
      </div>
      <p className="flex items-start gap-1.5 text-[13px] leading-snug text-ink-600">
        <Lock className="mt-0.5 size-3.5 shrink-0 text-accent-strong" strokeWidth={1.75} aria-hidden />
        Reminders only go to you. We never message your employer. Every reminder has a one-tap unsubscribe.
      </p>
    </Card>
  );
}

function Channel({ icon, label, note, on, onToggle, pro }: { icon: React.ReactNode; label: string; note?: string; on?: boolean; onToggle?: () => void; pro?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-[16px] bg-surface px-3.5 py-2.5">
      <span className="text-accent-strong">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        <span className="text-[13px] text-ink-600">{pro ? "Pro · opt-in, reply STOP to end" : note}</span>
      </span>
      {pro ? (
        <span className="rounded-full bg-accent-ink px-2.5 py-1 text-[13px] font-bold uppercase tracking-[0.04em] text-white">Pro</span>
      ) : (
        <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onToggle} className={clsx("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-accent-strong" : "bg-track")}>
          <motion.span className="absolute top-1 size-5 rounded-full bg-white shadow" initial={false} animate={{ left: on ? 24 : 4 }} transition={spring} />
        </button>
      )}
    </div>
  );
}

const fmt = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
};
