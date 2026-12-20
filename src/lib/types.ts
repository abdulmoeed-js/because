export type ProofType = "how_often" | "prevented" | "decision" | "their_words" | "reached";

export type Entry = {
  id: string;
  did: string;
  result: string; // empty string = needs a result
  proofType?: ProofType;
  proofHints: string[]; // proof the user marked (Link, Quote...), real proof capture is slice 3
  loggedAt: string; // ISO, set once at capture and never changed
  updatedAt?: string;
  slot?: EntrySlot; // set when the entry was logged against an hour in the Hours view
};

/** The work-hours slot an entry belongs to. Times are local wall-clock times. */
export type EntrySlot = { date: string; start: string; mins: number };

export const proofTypeLabel: Record<ProofType, string> = {
  how_often: "How often",
  prevented: "Prevented",
  decision: "Decision",
  their_words: "Their words",
  reached: "Reached",
};
