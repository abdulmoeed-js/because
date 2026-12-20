"use client";

import { Sparkles } from "lucide-react";
import { rolePacks, roleStore, useRole, type RoleId } from "@/lib/role-packs";

/** Optional role, shown as a chip beside the composer tools. Changes which ideas show. */
export function RolePicker() {
  const role = useRole();
  return (
    <label className="relative inline-flex min-h-10 items-center gap-1.5 rounded-full bg-chip pl-3.5 pr-3 text-[14px] text-ink-600 transition-colors focus-within:ring-2 focus-within:ring-accent hover:bg-accent-soft">
      <Sparkles className="size-4 text-accent-strong" strokeWidth={1.75} aria-hidden />
      Ideas for
      <select
        value={role.id}
        onChange={(e) => roleStore.set(e.target.value as RoleId)}
        className="cursor-pointer bg-transparent font-semibold text-ink focus:outline-none"
      >
        {rolePacks.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
      <span className="sr-only">(optional)</span>
    </label>
  );
}
