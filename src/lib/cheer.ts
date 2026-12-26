import { toast } from "sonner";

/** Friendly, varied toasts so the product feels alive. Copy stays short and plain. */
const saved = [
  "Saved. You will be glad you wrote this down.",
  "Saved to your record.",
  "Added to your record. Nice work.",
  "That counts. Saved.",
];
const needsResult = [
  "Saved. Add what changed when you can.",
  "Saved. You can say what changed later.",
];

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

export const cheer = {
  saved: (hasResult: boolean) => toast(pick(hasResult ? saved : needsResult)),
  resultAdded: () => toast("Saved. Your win now says what changed."),
  proofAdded: () => toast(pick(["Proof added. This makes your win stronger.", "Proof saved with your win.", "Proof added. Ready for your next review."])),
  streak: (weeks: number) => toast(`${weeks} weeks in a row. Keep it going.`),
  recapDone: () => toast("Week reviewed. Your next review just got easier."),
  copied: (text?: string) => toast("Copied. Paste it anywhere.", { description: text }),
  error: (message = "That didn't save. Try again?") => toast(message),
};

/** Delete with an Undo button in the toast. */
export function deletedToast(onUndo: () => void) {
  toast("Win deleted.", { action: { label: "Undo", onClick: onUndo }, duration: 6000 });
}
