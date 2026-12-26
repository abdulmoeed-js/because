"use client";

import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { useEffect } from "react";
import { authEnabled } from "@/lib/supabase";
import { startSync } from "@/lib/sync";

/** App-wide providers. MotionConfig follows the user's reduced-motion setting. */
export function Providers({ children }: { children: React.ReactNode }) {
  // Backup and sync run only when accounts are switched on and someone is signed in.
  useEffect(() => (authEnabled ? startSync() : undefined), []);
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster
        position="top-center"
        offset={16}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              "flex items-center gap-3 rounded-[24px] bg-ink text-white px-5 py-3 shadow-[var(--shadow-float)] text-[15px] font-medium",
            icon: "text-accent",
            description: "mt-0.5 text-[15px] font-normal leading-snug text-white/80",
            actionButton: "ml-2 rounded-full bg-accent px-3 py-1 text-[15px] font-semibold text-accent-ink",
          },
        }}
      />
    </MotionConfig>
  );
}
