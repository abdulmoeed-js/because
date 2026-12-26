"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { CloudUpload, LogOut, RefreshCw, UserX } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Card, IconRing } from "@/components/ui/card";
import { signOut, useAuth } from "@/lib/auth";
import { releaseDevice } from "@/lib/device-owner";
import { syncNow, useSyncStatus } from "@/lib/sync";
import { useClock } from "@/lib/use-clock";
import { track } from "@/lib/analytics";

/** Account: sign in to back up, or see sync state, sign out and delete the account. */
export function AccountCard() {
  const auth = useAuth();
  const sync = useSyncStatus();
  const now = useClock();
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (auth.status === "off") return null;

  if (auth.status !== "in") {
    return (
      <Card className="relative flex flex-col gap-4 overflow-hidden">
        <div className="flex items-center gap-3">
          <IconRing><CloudUpload className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
          <div>
            <h2 className="text-[17px] font-bold text-ink">Back up your record</h2>
            <p className="text-[15px] text-ink-600">Right now it lives only on this device. Sign in to keep it safe and get email reminders.</p>
          </div>
        </div>
        <Link href="/signin?next=/settings" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 font-semibold text-accent-ink hover:brightness-[0.97]">
          Sign in or create an account
        </Link>
      </Card>
    );
  }

  async function removeAccount() {
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 4000);
      return;
    }
    setDeleting(true);
    const res = await fetch("/api/account/delete", { method: "POST" });
    setDeleting(false);
    if (!res.ok) {
      toast.error("Couldn't delete your account. Try again, or contact us from the privacy page.");
      return;
    }
    track("account_deleted");
    await signOut();
    releaseDevice();
    toast("Account deleted. Your log is still on this device.");
  }

  const ago = sync.lastAt && now ? since(now - Date.parse(sync.lastAt)) : null;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <IconRing><CloudUpload className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold text-ink">Your account</h2>
          <p className="truncate text-[13px] text-ink-600">{auth.email}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-[16px] bg-white px-4 py-3" aria-live="polite">
        <span className={clsx("size-2.5 shrink-0 rounded-full", sync.state === "error" ? "bg-danger" : "bg-accent-strong", sync.state === "syncing" && "animate-pulse")} aria-hidden />
        <span className="flex-1 text-[15px] text-ink">
          {sync.state === "syncing" ? "Backing up…" : sync.state === "error" ? "Backup paused. We'll try again." : ago ? `Backed up ${ago}` : "Checking your backup…"}
        </span>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={async () => {
            track("sync_manual");
            if (await syncNow()) toast("Your record is backed up.");
            else toast.error("Couldn't back up. Check your internet and try again. Your record is still on this device.");
          }}
          disabled={sync.state === "syncing"}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-[13px] font-semibold text-accent-strong hover:bg-accent/60 disabled:opacity-50"
        >
          <RefreshCw className={clsx("size-3.5", sync.state === "syncing" && "animate-spin")} aria-hidden /> Sync now
        </motion.button>
      </div>
      <p className="text-[15px] leading-snug text-ink-600">Screenshots stay on the device you took them on. Everything else is backed up.</p>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={async () => {
            await signOut();
            track("signed_out");
            toast("Signed out. Your log stays on this device.", { description: "Sharing this computer? Use \"Delete everything on this device\" in Settings." });
          }}
        >
          <LogOut className="size-4" strokeWidth={1.75} aria-hidden /> Sign out
        </Button>
        <Button type="button" variant="ghost" disabled={deleting} className={clsx("text-danger", confirm && "bg-danger/10")} onClick={removeAccount}>
          <UserX className="size-4" strokeWidth={1.75} aria-hidden /> {deleting ? "Deleting…" : confirm ? "Tap again to delete your account" : "Delete account"}
        </Button>
      </div>
    </Card>
  );
}

function since(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}
