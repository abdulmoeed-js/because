"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { motion } from "motion/react";
import { ArrowRight, Briefcase, CloudUpload, EyeOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, IconRing } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { ReminderCard } from "@/components/recap/reminder-card";
import { rolePacks, roleStore, useRole } from "@/lib/role-packs";
import { emailOn, useReminder } from "@/lib/recap-store";
import { useAuth } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { useSyncStatus } from "@/lib/sync";
import { track } from "@/lib/analytics";
import { listStagger, fadeUp, spring } from "@/lib/motion";

const WELCOMED = "because.welcomed.v1";

const PROMISES = [
  { icon: EyeOff, title: "Private by default", body: "Only you can see your log. No employer, manager or team can." },
  { icon: CloudUpload, title: "Backed up to your account", body: "Change phones or clear your browser and your record is still here." },
  { icon: Trash2, title: "Yours to take or delete", body: "Download everything or delete your account any time in Settings." },
];

/** First run after sign-up: the privacy promise, an optional role, and the reminder. Under a minute. */
export function WelcomeFlow() {
  const router = useRouter();
  const auth = useAuth();
  const role = useRole();
  const reminder = useReminder();
  const sync = useSyncStatus();

  useEffect(() => {
    if (auth.status === "out") router.replace("/signin");
  }, [auth.status, router]);

  function finish() {
    window.localStorage.setItem(WELCOMED, new Date().toISOString());
    track("welcome_done", { role_set: role.id !== "general", email_reminder: emailOn(reminder) });
    toast.success("All set. Log your first win.");
    const next = safeNext(new URLSearchParams(window.location.search).get("next"));
    router.push(next === "/welcome" ? "/" : next);
  }

  return (
    <motion.div variants={listStagger} initial="hidden" animate="show" className="flex flex-col gap-6">
      <motion.div variants={fadeUp} transition={spring} className="flex flex-col gap-2">
        <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-accent-strong">
          {auth.status === "in" ? `Signed in as ${auth.email}` : "Welcome"}
        </p>
        <h1 className="text-[32px] font-bold leading-[38px] tracking-[-0.015em]">You&apos;re in. Here&apos;s our promise.</h1>
        {sync.pulled ? <p className="text-[15px] text-ink-600">We brought your record over from your account.</p> : null}
      </motion.div>

      <motion.ul variants={fadeUp} transition={spring} className="flex flex-col gap-2">
        {PROMISES.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex items-start gap-3 rounded-[20px] bg-white p-4 shadow-[var(--shadow-float)]">
            <IconRing><Icon className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
            <span className="flex flex-col">
              <span className="text-[16px] font-bold text-ink">{title}</span>
              <span className="text-[14px] text-ink-600">{body}</span>
            </span>
          </li>
        ))}
      </motion.ul>

      <motion.div variants={fadeUp} transition={spring}>
        <Card className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <IconRing><Briefcase className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
            <div>
              <h2 className="text-[17px] font-bold text-ink">What kind of work do you do?</h2>
              <p className="text-[13px] text-ink-600">Optional. It picks your suggestions and counters. Change it any time.</p>
            </div>
          </div>
          <div role="group" aria-label="Role" className="flex flex-wrap gap-2">
            {rolePacks.map((p) => (
              <Chip key={p.id} selected={p.id === role.id} onClick={() => roleStore.set(p.id)}>{p.label}</Chip>
            ))}
          </div>
        </Card>
      </motion.div>

      <motion.div variants={fadeUp} transition={spring}>
        <ReminderCard />
      </motion.div>

      <motion.div variants={fadeUp} transition={spring} className="sticky bottom-4 z-10">
        <Button type="button" size="lg" onClick={finish} className="w-full shadow-[var(--shadow-float)]">
          Start logging <ArrowRight className="size-5" aria-hidden />
        </Button>
      </motion.div>
    </motion.div>
  );
}
