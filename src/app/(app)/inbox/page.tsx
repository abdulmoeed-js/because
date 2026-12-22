import { redirect } from "next/navigation";
import { InboxView } from "@/components/inbox/inbox-view";
import { features } from "@/lib/features";

/** The Inbox is switched off: weak wins are fixed in the weekly review, so old links go there. */
export default function Page() {
  if (!features.inbox) redirect("/review?period=week");
  return <InboxView />;
}
