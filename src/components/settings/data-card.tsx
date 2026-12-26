"use client";

import { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { Card, IconRing } from "@/components/ui/card";
import { allLocalData, deleteAllLocalData, download } from "@/lib/history";
import { track } from "@/lib/analytics";
import { signOut, useAuth } from "@/lib/auth";

const stamp = () => new Date().toISOString().slice(0, 10);

/** Download everything as JSON, or wipe it from this device (two taps, no pop-up). */
export function DataCard({ count, className }: { count: number; className?: string }) {
  const [confirm, setConfirm] = useState(false);
  const signedIn = useAuth().status === "in";
  async function remove() {
    if (!confirm) {
      setConfirm(true);
      setTimeout(() => setConfirm(false), 4000);
      return;
    }
    // Signed in: sign out first, or the next sync would bring it all back from the backup.
    if (signedIn) await signOut();
    deleteAllLocalData();
    window.location.reload();
  }
  return (
    <Card className={clsx("flex flex-col gap-3", className)}>
      <div className="flex items-center gap-3">
        <IconRing><Download className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
        <div>
          <h2 className="text-[17px] font-bold text-ink">Your data</h2>
          <p className="text-[15px] text-ink-600">It&apos;s yours. Take all of it, or wipe it, any time.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            download(`because-all-data-${stamp()}.json`, JSON.stringify(allLocalData(), null, 2), "application/json");
            track("export", { format: "json", count, filtered: false });
            toast("Downloaded all your data.");
          }}
        >
          <Download className="size-4" strokeWidth={1.75} aria-hidden /> Download all my data
        </Button>
        <Button type="button" variant="ghost" className={clsx("text-danger", confirm && "bg-danger/10")} onClick={remove}>
          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden /> {confirm ? "Tap again to delete everything" : signedIn ? "Delete from this device and sign out" : "Delete everything on this device"}
        </Button>
      </div>
    </Card>
  );
}
