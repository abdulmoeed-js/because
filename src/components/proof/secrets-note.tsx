"use client";

import { useState } from "react";
import { useEntries } from "@/lib/entry-store";

/** Shown until the first proof is saved: most employers have rules about what may leave work. */
export function SecretsNote({ canHide = false }: { /** The confidential switch is on the same screen. */ canHide?: boolean }) {
  const hasProof = useEntries().some((e) => e.proofs?.length);
  const [first] = useState(!hasProof); // stays put while this form is open
  if (!first) return null;
  return (
    <p className="rounded-[var(--radius-input)] bg-accent-soft px-3.5 py-3 text-[15px] leading-snug text-ink">
      <b className="font-semibold">Leave out company secrets,</b> client names and private data.{canHide && " Not sure? Turn on Confidential."}
    </p>
  );
}
