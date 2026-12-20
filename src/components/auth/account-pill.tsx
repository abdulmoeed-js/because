"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { CloudUpload } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { spring } from "@/lib/motion";

/** Top-right: a nudge to back up when signed out, your initial when signed in. Hidden until accounts open. */
export function AccountPill() {
  const auth = useAuth();
  return (
    <AnimatePresence>
      {auth.status === "out" && (
        <motion.span key="out" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={spring}>
          <Link href="/signin" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[14px] font-semibold text-accent-strong hover:bg-accent/60">
            <CloudUpload className="size-4" strokeWidth={1.75} aria-hidden /> Back up
          </Link>
        </motion.span>
      )}
      {auth.status === "in" && (
        <motion.span key="in" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={spring}>
          <Link href="/settings" aria-label={`Account, signed in as ${auth.email}`} className="flex size-10 items-center justify-center rounded-full bg-accent font-display text-[16px] font-black uppercase text-accent-ink">
            {(auth.email[0] ?? "?").toUpperCase()}
          </Link>
        </motion.span>
      )}
    </AnimatePresence>
  );
}
