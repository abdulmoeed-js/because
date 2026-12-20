"use client";

import { useSyncExternalStore } from "react";

/** Current time, ticking every 30 s. 0 during prerender so server output stays deterministic. */
export function useClock() {
  return useSyncExternalStore(
    (cb) => {
      const id = setInterval(cb, 30_000);
      return () => clearInterval(id);
    },
    () => Math.floor(Date.now() / 30_000) * 30_000,
    () => 0,
  );
}
