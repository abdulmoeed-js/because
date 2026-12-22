import { AnimatedNumber } from "@/components/motion/animated-number";

/** "You've captured 2 wins today." Recognises what's there; never a target or a score. */
export function WinsCaptured({ count, when }: { count: number; when: "today" | "past" | "future" }) {
  if (!count) return <span aria-live="polite">{when === "today" ? "What did you get done? One line is enough." : when === "past" ? "No wins captured that day. You can still add one." : "This day hasn't happened yet."}</span>;
  return (
    <span aria-live="polite">
      You&apos;ve captured <span className="font-semibold text-ink"><AnimatedNumber value={count} /> {count === 1 ? "win" : "wins"}</span> {when === "today" ? "today" : "that day"}.
    </span>
  );
}
