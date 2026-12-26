import { redirect } from "next/navigation";

/** You is now one page, the settings. Old links and bookmarks still point here. */
export default function Page() {
  redirect("/settings");
}
