"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Plus } from "lucide-react";
import { WinForm } from "@/components/log/win-form";
import { ResultHelper } from "@/components/result-helper/result-helper";
import { Button } from "@/components/ui/button";
import { Popsheet } from "@/components/ui/popsheet";
import { closeWinForm, openWinForm, useWinForm } from "@/lib/win-form";
import type { Entry } from "@/lib/types";

const FORM_ID = "win-form";

/** The add-a-win form over any page: a sheet on phones, a dialog from tablet up. */
export function WinSheet() {
  const path = usePathname();
  const form = useWinForm();
  const [helper, setHelper] = useState<Entry[] | null>(null);

  // Links to /#new open the form. Any other page change closes it.
  useEffect(() => {
    if (window.location.hash === "#new") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
      openWinForm();
    }
    return closeWinForm;
  }, [path]);

  return (
    <>
      <Popsheet modal open={form.open} onClose={closeWinForm} title="Add a win" footer={<Button type="submit" form={FORM_ID} className="flex-1">Save win</Button>}>
        <WinForm key={form.id} id={FORM_ID} slot={form.slot} onDone={closeWinForm} onNeedsResult={setHelper} />
      </Popsheet>
      <AnimatePresence>{helper && helper.length > 0 && <ResultHelper key="rh" queue={helper} onClose={() => setHelper(null)} />}</AnimatePresence>
    </>
  );
}

/** The box on Today. It looks like a field and opens the form. */
export function AddWinBox() {
  return (
    <button
      type="button"
      onClick={() => openWinForm()}
      className="group flex w-full items-center gap-3 rounded-[var(--radius-card)] bg-page p-3 text-left shadow-[0_1px_2px_rgba(14,15,12,0.04),0_12px_32px_rgba(75,42,156,0.10)] transition-shadow duration-300 hover:shadow-[0_1px_2px_rgba(14,15,12,0.05),0_16px_40px_rgba(75,42,156,0.16)]"
    >
      <span className="flex size-11 flex-none items-center justify-center rounded-full bg-accent text-accent-ink transition-transform duration-300 group-hover:rotate-90"><Plus className="size-5" strokeWidth={2.25} aria-hidden /></span>
      <span className="text-[17px] font-semibold text-ink">Add a win</span>
    </button>
  );
}
