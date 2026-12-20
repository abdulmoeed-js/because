"use client";

import { Sparkles, UserRound } from "lucide-react";
import { rolePacks, roleProfiles, roleStore, useRole, useRoles, type RoleId } from "@/lib/role-packs";

const pill =
  "relative inline-flex min-h-10 items-center gap-1.5 rounded-full bg-chip pl-3.5 pr-3 text-[14px] text-ink-600 transition-colors focus-within:ring-2 focus-within:ring-accent hover:bg-accent-soft";

/**
 * Beside the composer tools. With one role: pick which ideas show. With several roles:
 * pick which role this win is for (its ideas come along).
 */
export function RolePicker() {
  const role = useRole();
  const roles = useRoles();
  if (roles.profiles.length > 1) {
    return (
      <label className={pill}>
        <UserRound className="size-4 text-accent-strong" strokeWidth={1.75} aria-hidden />
        As
        <select value={roles.active} onChange={(e) => roleProfiles.setActive(e.target.value)} className="cursor-pointer bg-transparent font-semibold text-ink focus:outline-none">
          {roles.profiles.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <label className={pill}>
      <Sparkles className="size-4 text-accent-strong" strokeWidth={1.75} aria-hidden />
      Ideas for
      <select value={role.id} onChange={(e) => roleStore.set(e.target.value as RoleId)} className="cursor-pointer bg-transparent font-semibold text-ink focus:outline-none">
        {rolePacks.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
      <span className="sr-only">(optional)</span>
    </label>
  );
}
