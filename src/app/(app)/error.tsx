"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Friendly fallback if a screen crashes. Entries live on the device, so nothing is lost. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error.digest ?? "screen error");
  }, [error]);
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-warning-soft text-2xl font-bold text-warning-ink">!</span>
      <h1 className="text-[24px] font-bold text-ink">Something went wrong on this screen.</h1>
      <p className="max-w-sm text-[15px] text-ink-600">Your entries are safe on this device. Try again, and if it keeps happening, reload the page.</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </div>
  );
}
