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

/** Shown on Today only while the day is empty. It opens the same form as "Add win" in the dock. */
export function AddWinBox() {
  return (
    <section aria-labelledby="add-win" className="flex flex-col items-stretch gap-1 rounded-[var(--radius-card)] bg-surface px-5 py-6">
      <h2 id="add-win" className="text-[24px] font-bold leading-7 text-ink">What did you get done?</h2>
      <p className="text-[15px] text-ink-600">One line is enough.</p>
      <Button type="button" onClick={() => openWinForm()} className="mt-3 w-fit"><Plus className="size-5" strokeWidth={2.25} aria-hidden /> Add a win</Button>
    </section>
  );
}
