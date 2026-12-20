"use client";

import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";

/** App-wide providers. MotionConfig follows the user's reduced-motion setting. */
export function Providers({ children }: { children: React.ReactNode }) {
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
              "flex items-center gap-3 rounded-full bg-ink text-white px-5 py-3 shadow-[var(--shadow-float)] text-[15px] font-medium",
            icon: "text-accent",
            actionButton: "ml-2 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-ink",
          },
        }}
      />
    </MotionConfig>
  );
}
