"use client";

import { useState } from "react";
import { MonthRecap } from "@/components/recap/month-recap";
import { RecapFlow } from "@/components/recap/recap-flow";
import { Segmented } from "@/components/ui/segmented";

/** Recap for the week (three quick steps) or the month (a page to read). */
export function RecapView() {
  const [span, setSpan] = useState<"week" | "month">("week");
  const picker = <Segmented label="Recap period" options={[{ id: "week", label: "Week" }, { id: "month", label: "Month" }]} value={span} onChange={setSpan} />;
  return span === "week" ? <RecapFlow picker={picker} /> : <MonthRecap picker={picker} />;
}
