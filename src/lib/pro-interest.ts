"use client";

import { useSyncExternalStore } from "react";
import { localValue } from "@/lib/local-value";
import { track } from "@/lib/analytics";

/** "Tell us you want Pro" on this device. Counts willingness to pay before any price is charged. */
/** The same, for buying one review pack without a subscription. */
const packInterest = localValue<boolean>("because.pack-interest.v1", false);
const proInterest = localValue<boolean>("because.pro-interest.v1", false);

export const useProInterest = () => useSyncExternalStore(proInterest.subscribe, proInterest.get, () => false);

export const usePackInterest = () => useSyncExternalStore(packInterest.subscribe, packInterest.get, () => false);

export function markProInterest(from: "plan" | "review_pack") {
  (from === "plan" ? proInterest : packInterest).set(true);
  track("pro_interest", { from });
}
