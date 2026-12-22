import { redirect } from "next/navigation";

/** The recap is now the week in Review. Reminder emails already sent and old bookmarks still point here. */
export default function Page() {
  redirect("/review?period=week");
}
