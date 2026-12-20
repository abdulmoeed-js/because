import { CalendarDays } from "lucide-react";
import { ComingSoon } from "@/components/ui/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Friday recap"
      icon={<CalendarDays className="size-7" strokeWidth={1.75} aria-hidden />}
      blurb="Two minutes every Friday to turn the week into proof."
      points={["Your week's wins in one view", "Fill in missing results fast", "A reminder at the time you pick"]}
    />
  );
}
