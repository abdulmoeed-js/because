"use client";

import { rolePacks, roleStore, useRole, type RoleId } from "@/lib/role-packs";

/** Optional role. Changes which suggestions show. Skipping keeps "General". */
export function RolePicker() {
  const role = useRole();
  return (
    <label className="flex items-center justify-center gap-2 text-[13px] text-ink-600">
      Suggestions for
      <select
        value={role.id}
        onChange={(e) => roleStore.set(e.target.value as RoleId)}
        className="min-h-9 rounded-full bg-chip px-3 text-[13px] font-semibold text-ink focus:outline-none"
      >
        {rolePacks.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
      <span className="sr-only">(optional)</span>
    </label>
  );
}
