import { toast } from "sonner";

/** Friendly, varied toasts so the product feels alive. Copy stays short and plain. */
const saved = [
  "Saved. Future you says thanks.",
  "On the record.",
  "Added to your record. Nice work.",
  "That counts. Saved.",
];
const needsResult = [
  "Saved. Add what changed when you can.",
  "Saved. One tap to add the result later.",
];

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

export const cheer = {
  saved: (hasResult: boolean) => toast(pick(hasResult ? saved : needsResult)),
  resultAdded: () => toast("Result added. That's proof."),
  proofAdded: () => toast(pick(["Proof added. Hard to argue with that.", "Receipts saved.", "Proof attached. Review season, sorted."])),
  streak: (weeks: number) => toast(`${weeks} weeks in a row. Keep it going.`),
  recapDone: () => toast("Week reviewed. Your next review is writing itself."),
  copied: (text?: string) => toast("Copied. Paste it anywhere.", { description: text }),
  error: (message = "That didn't save. Try again?") => toast(message),
};

/** Delete with an Undo button in the toast. */
export function deletedToast(onUndo: () => void) {
  toast("Entry deleted.", { action: { label: "Undo", onClick: onUndo }, duration: 6000 });
}
