import { Settings } from "lucide-react";
import { ComingSoon } from "@/components/ui/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Settings"
      icon={<Settings className="size-7" strokeWidth={1.75} aria-hidden />}
      blurb="Your account, reminders and role, all in one place."
      points={["Sign in with email or phone", "Pick your reminder day and time", "Change your role suggestions"]}
    />
  );
}
