"use client";

import { UserRound } from "lucide-react";
import { roleProfiles, useRoles } from "@/lib/role-packs";

const pill =
  "relative inline-flex min-h-11 items-center gap-1.5 rounded-full bg-page pl-3.5 pr-3 text-[15px] text-ink-600 ring-[1.5px] ring-inset ring-outline transition-colors focus-within:ring-accent-strong hover:bg-accent-soft";

/**
 * Beside the composer tools. With one role: pick which ideas show. With several roles:
 * pick which role this win is for (its ideas come along).
 */
export function RolePicker() {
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
  // With one role the ideas follow the pack chosen in You → Roles, so capture stays short.
  return null;
}
