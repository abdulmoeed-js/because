"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { downloadEverything } from "@/lib/history";
import { localValue } from "@/lib/local-value";
import { spring } from "@/lib/motion";

const seen = localValue<boolean>("because.trustnote.v1", false);

/** Once, after the first save: where the wins are kept, and that they can be taken or deleted. */
export function TrustNote({ count }: { count: number }) {
  const hidden = useSyncExternalStore(seen.subscribe, seen.get, () => true);
  const signedIn = useAuth().status === "in";
  const wins = count === 1 ? "Your win is" : "Your wins are";
  return (
    <AnimatePresence initial={false}>
      {!hidden && count > 0 && (
        <motion.section key="trust" aria-labelledby="trust" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
          <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border-[1.5px] border-outline p-4 desktop:p-5">
            <h2 id="trust" className="flex items-center gap-2 text-[17px] font-bold text-ink">
              <Lock className="size-5 flex-none text-accent-strong" strokeWidth={1.75} aria-hidden /> {wins} {signedIn ? "backed up to your account" : "on this device"}
            </h2>
            <p className="text-[15px] text-ink-600">We never share {count === 1 ? "it" : "them"} with your employer. You can download or delete everything at any time.</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Button type="button" variant="secondary" onClick={() => seen.set(true)}>Got it</Button>
              <Button type="button" variant="link" onClick={() => downloadEverything(count)}>Download everything</Button>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
