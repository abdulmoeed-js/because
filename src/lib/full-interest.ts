"use client";

import { useSyncExternalStore } from "react";
import { localValue } from "@/lib/local-value";
import { track } from "@/lib/analytics";

/** "Tell us you want this" on this device: interest in the full app, paid once, before checkout exists. */
const interest = localValue<boolean>("because.pack-interest.v1", false);

export const useFullInterest = () => useSyncExternalStore(interest.subscribe, interest.get, () => false);

export function markFullInterest(from: "plan" | "review_pack") {
  interest.set(true);
  track("pro_interest", { from });
}
