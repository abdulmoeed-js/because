import { redirect } from "next/navigation";
import { InboxView } from "@/components/inbox/inbox-view";
import { features } from "@/lib/features";

/** The Inbox is switched off: weak wins are fixed in the Friday recap, so old links go there. */
export default function Page() {
  if (!features.inbox) redirect("/recap");
  return <InboxView />;
}
