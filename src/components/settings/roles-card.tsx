"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Briefcase, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";
import { Card, IconRing } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MAX_ROLES, rolePacks, roleProfiles, useRoles, type RoleId } from "@/lib/role-packs";
import { spring } from "@/lib/motion";
import { features } from "@/lib/features";

/** Your roles: one or more hats you wear, each with its own name and ideas. */
export function RolesCard() {
  const roles = useRoles();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [pack, setPack] = useState<RoleId>("general");
  const multi = roles.profiles.length > 1;

  // One role: the only choice is which ideas to show, so ask just that.
  const single = !features.multipleRoles && !multi ? roles.profiles[0] : null;

  function add(e: React.FormEvent) {
    e.preventDefault();
    const p = roleProfiles.add(name, pack);
    if (!p) return;
    toast(`${p.name} added. New wins go to it until you switch.`);
    setAdding(false);
    setName("");
  }

  return (
    <Card id="role" className="flex scroll-mt-32 flex-col gap-4">
      <div className="flex items-center gap-3">
        <IconRing><Briefcase className="size-5" strokeWidth={1.75} aria-hidden /></IconRing>
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2 text-[17px] font-bold text-ink">
            {features.multipleRoles ? "Your roles" : "Your role"}
          </h2>
          <p className="text-[15px] text-ink-600">{features.multipleRoles ? "A day job, a side project, a volunteer role. Each has its own ideas, and you can filter and export by role." : "Ideas and suggestions follow your role. Change it any time."}</p>
        </div>
      </div>

      {single && (
        <select
          value={single.pack}
          aria-label="Your role"
          onChange={(e) => {
            const pack = rolePacks.find((r) => r.id === e.target.value);
            if (pack) roleProfiles.update(single.id, { pack: pack.id, ...(rolePacks.some((r) => r.label === single.name) ? { name: pack.label } : {}) });
          }}
          className="min-h-11 w-full cursor-pointer rounded-full bg-page ring-[1.5px] ring-inset ring-outline px-4 text-[15px] font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        >
          {rolePacks.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
      )}

      {!single && <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {roles.profiles.map((p) => {
            const active = p.id === roles.active;
            return (
              <motion.li
                key={p.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={spring}
                className={clsx("flex list-none flex-wrap items-center gap-2 rounded-[18px] p-2.5 transition-colors", active ? "bg-page shadow-[0_0_0_2px_var(--color-accent)]" : "bg-page/60 hover:bg-page")}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`Use ${p.name} for new wins`}
                  onClick={() => roleProfiles.setActive(p.id)}
                  className={clsx("flex size-6 flex-none items-center justify-center rounded-full border-2 transition-colors", active ? "border-accent-strong" : "border-ink-400 hover:border-accent-strong")}
                >
                  {active && <motion.span layoutId="role-dot" transition={spring} className="size-3 rounded-full bg-accent-strong" />}
                </button>
                <input
                  value={p.name}
                  aria-label="Role name"
                  onChange={(e) => roleProfiles.update(p.id, { name: e.target.value })}
                  className="min-h-11 min-w-0 flex-1 rounded-xl bg-transparent px-2 text-[15px] font-semibold text-ink focus:bg-surface focus:outline-none"
                />
                <label className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-chip px-3 text-[13px] text-ink-600">
                  Ideas
                  <select value={p.pack} onChange={(e) => roleProfiles.update(p.id, { pack: e.target.value as RoleId })} className="cursor-pointer bg-transparent font-semibold text-ink focus:outline-none">
                    {rolePacks.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </label>
                {multi && (
                  <button
                    type="button"
                    aria-label={`Remove ${p.name}`}
                    onClick={() => {
                      roleProfiles.remove(p.id);
                      toast(`${p.name} removed. Its wins stay in your record.`);
                    }}
                    className="flex size-10 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                  </button>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>}

      <AnimatePresence initial={false} mode="wait">
        {adding ? (
          <motion.form key="form" onSubmit={add} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="flex flex-wrap items-center gap-2 overflow-hidden">
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Side project" aria-label="New role name" className="min-h-11 min-w-0 flex-1 rounded-full bg-page px-4 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-accent" />
            <label className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-page px-3 text-[13px] text-ink-600">
              Ideas
              <select value={pack} onChange={(e) => setPack(e.target.value as RoleId)} aria-label="Ideas for the new role" className="cursor-pointer bg-transparent font-semibold text-ink focus:outline-none">
                {rolePacks.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </label>
            <Button type="submit" className="h-11 px-4 text-[15px]">Add role</Button>
            <Button type="button" variant="ghost" className="h-10 px-3 text-[15px]" onClick={() => setAdding(false)}>Cancel</Button>
          </motion.form>
        ) : !features.multipleRoles ? null : roles.profiles.length < MAX_ROLES ? (
          <motion.button key="add" type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} onClick={() => setAdding(true)} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-accent px-4 text-[15px] font-semibold text-accent-strong transition-colors hover:bg-accent-soft">
            <Plus className="size-4" strokeWidth={2} aria-hidden /> Add another role
          </motion.button>
        ) : (
          <p key="max" className="text-[15px] text-ink-600">You can have up to {MAX_ROLES} roles.</p>
        )}
      </AnimatePresence>
    </Card>
  );
}
