export type ProofType = "how_often" | "prevented" | "decision" | "their_words" | "reached";

export type Entry = {
  id: string;
  did: string;
  result: string; // empty string = needs a result
  proofType?: ProofType;
  proofHints: string[]; // proof the user marked (Link, Quote...), real proof capture is slice 3
  loggedAt: string; // ISO, when it was written down: set once and never changed
  updatedAt?: string;
  slot?: EntrySlot; // when the work was done; older wins without it use loggedAt (see work-time.ts)
  proofs?: Proof[];
  context?: ProofContext; // used when there is no proof to attach
  confidential?: boolean; // keep only the one line: no links, quotes or screenshots
  roleId?: string; // which of your roles this win belongs to (only set when you have more than one)
};

export type ProofKind = "link" | "quote" | "screenshot" | "count";

/** One piece of proof. Quotes keep the speaker's role only, never a name. */
export type Proof = {
  id: string;
  kind: ProofKind;
  url?: string;
  text?: string;
  speakerRole?: string;
  imageId?: string; // screenshot blob in IndexedDB on this device
  count?: number;
  unit?: string;
};

/** Safe context instead of proof: where it happened and who saw it, by role. */
export type ProofContext = { where?: string; seenBy?: string[] };

/** When the work was done, in local wall-clock time. mins is 60 for a whole hour in Hours, 0 for a point in time. */
export type EntrySlot = { date: string; start: string; mins: number };

export const proofTypeLabel: Record<ProofType, string> = {
  how_often: "How often",
  prevented: "What didn't happen",
  decision: "Decision shaped",
  their_words: "Their words",
  reached: "Where it went",
};

export const proofTypeHint: Record<ProofType, string> = {
  how_often: "You do it often, and it adds up",
  prevented: "A problem that didn't happen because of you",
  decision: "Your work changed what someone decided",
  their_words: "Someone said it helped",
  reached: "Others picked it up and used it",
};
