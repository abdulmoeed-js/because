"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Camera, EyeOff, Hash, Link2, MapPin, Quote, ShieldCheck, Sparkles, X } from "lucide-react";
import clsx from "clsx";
import { SecretsNote } from "@/components/proof/secrets-note";
import { Chip } from "@/components/ui/chip";
import {
  compressImage,
  hostOf,
  imageStore,
  isUrl,
  withScheme,
  kindLabel,
  newProof,
  sensitiveKinds,
  speakerRoles,
  suggestProofType,
  useImageUrl,
  wherePlaces,
  type ProofDraft,
} from "@/lib/proof";
import { proofTypeHint, proofTypeLabel, type Proof, type ProofKind, type ProofType } from "@/lib/types";
import { spring } from "@/lib/motion";
import { features } from "@/lib/features";

const kindIcon: Record<ProofKind, typeof Link2> = { link: Link2, quote: Quote, screenshot: Camera, count: Hash };
const allKinds: ProofKind[] = ["link", "quote", "screenshot", "count"];
const kindOn: Record<ProofKind, boolean> = { link: true, quote: true, screenshot: features.screenshotProof, count: features.countProof };
const inputCls =
  "w-full rounded-[var(--radius-input)] bg-page px-3 py-2.5 text-[15px] text-ink placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent";

/**
 * Proof for one win: link, quote (speaker role only), screenshot, count, or where it
 * happened and who saw it. Confidential mode keeps only the one line plus counts and where it happened.
 */
export function ProofEditor({
  value,
  onChange,
  did,
  result,
  idPrefix = "p",
}: {
  value: ProofDraft;
  onChange: (next: ProofDraft) => void;
  did: string;
  result: string;
  idPrefix?: string;
}) {
  const [pickType, setPickType] = useState<boolean>(features.proofTypePicker);
  const [showContext, setShowContext] = useState(Boolean(value.context.where || value.context.seenBy?.length));
  const set = (patch: Partial<ProofDraft>) => onChange({ ...value, ...patch });
  const setProof = (id: string, patch: Partial<Proof>) => set({ proofs: value.proofs.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  const removeProof = (id: string) => set({ proofs: value.proofs.filter((p) => p.id !== id) });
  const has = (k: ProofKind) => value.proofs.some((p) => p.kind === k);
  // Switched-off kinds stay visible only on a win that already has one, so old proof can still be edited or removed.
  const kinds = allKinds.filter((k) => kindOn[k] || has(k));
  const blocked = (k: ProofKind) => value.confidential && sensitiveKinds.includes(k);

  const suggested = suggestProofType(did, result, value.proofs);
  const showType = value.proofs.length > 0 || showContext || Boolean(value.proofType);

  return (
    <div className="flex flex-col gap-3">
      <SecretsNote canHide />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Add proof">
        {kinds.map((k) => {
          const Icon = kindIcon[k];
          const on = has(k);
          return (
            <Chip
              key={k}
              selected={on}
              disabled={blocked(k)}
              className={clsx(blocked(k) && "opacity-40")}
              onClick={() => (on ? set({ proofs: value.proofs.filter((p) => p.kind !== k) }) : set({ proofs: [...value.proofs, newProof(k)] }))}
            >
              <Icon className="size-4" strokeWidth={1.75} aria-hidden /> {on ? kindLabel[k] : `+ ${kindLabel[k]}`}
            </Chip>
          );
        })}
        <Chip selected={showContext} onClick={() => setShowContext((v) => !v)}>
          <MapPin className="size-4" strokeWidth={1.75} aria-hidden /> {showContext ? "Where it happened" : "+ Where it happened"}
        </Chip>
      </div>

      <AnimatePresence initial={false}>
        {value.proofs
          .filter((p) => !blocked(p.kind))
          .map((p) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
              <ProofItem proof={p} idPrefix={idPrefix} onChange={(patch) => setProof(p.id, patch)} onRemove={() => removeProof(p.id)} />
            </motion.div>
          ))}
        {showContext && (
          <motion.div key="ctx" layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
            <div className="flex flex-col gap-3 rounded-[var(--radius-action)] bg-accent-soft/70 p-3">
              <p className="text-[15px] text-accent-ink">Say where it happened and who saw it. The date and time are saved for you.</p>
              <ChipGroup label="Where" options={wherePlaces} value={value.context.where ? [value.context.where] : []} onToggle={(w) => set({ context: { ...value.context, where: value.context.where === w ? undefined : w } })} />
              <ChipGroup
                label="Who saw it (role only)"
                options={speakerRoles}
                value={value.context.seenBy ?? []}
                onToggle={(r) => {
                  const cur = value.context.seenBy ?? [];
                  set({ context: { ...value.context, seenBy: cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r] } });
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {showType && !pickType && (
          <motion.div key="auto" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-[15px] text-ink-600">
              {value.proofType ?? suggested ? (
                <>
                  <Sparkles className="size-3.5 text-accent-strong" strokeWidth={1.75} aria-hidden />
                  <span>Kind of proof: <b className="font-semibold text-ink">{proofTypeLabel[(value.proofType ?? suggested)!]}</b></span>
                </>
              ) : (
                <span>We&apos;ll label the kind of proof for you.</span>
              )}
              <button type="button" onClick={() => setPickType(true)} className="min-h-11 rounded-full px-2 font-semibold text-accent-strong underline-offset-4 hover:underline">
                Change
              </button>
            </p>
          </motion.div>
        )}
        {showType && pickType && (
          <motion.div key="type" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[15px] text-ink-600">What kind of proof is this?</span>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Proof type">
                {(Object.keys(proofTypeLabel) as ProofType[]).map((t) => (
                  <Chip key={t} selected={value.proofType === t} title={proofTypeHint[t]} onClick={() => set({ proofType: value.proofType === t ? undefined : t })}>
                    {suggested === t && value.proofType !== t && <Sparkles className="size-3.5 text-accent-strong" strokeWidth={1.75} aria-label="Suggested" />}
                    {proofTypeLabel[t]}
                  </Chip>
                ))}
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p key={value.proofType ?? suggested ?? "none"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-[15px] text-ink-600">
                  {value.proofType
                    ? proofTypeHint[value.proofType]
                    : suggested
                      ? `Looks like "${proofTypeLabel[suggested]}": ${proofTypeHint[suggested].toLowerCase()}. Tap to use it.`
                      : "Pick the one that fits best. It helps at review time."}
                </motion.p>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-action)] p-1">
        <span className="relative mt-0.5 inline-flex flex-none">
          <input
            type="checkbox"
            role="switch"
            className="peer sr-only"
            checked={value.confidential}
            onChange={(e) => {
              set({ confidential: e.target.checked });
              if (e.target.checked && value.proofs.some((p) => sensitiveKinds.includes(p.kind))) toast("Confidential on. Links, quotes and screenshots won't be saved.");
            }}
          />
          <span className="h-6 w-10 rounded-full bg-track transition-colors peer-checked:bg-accent-strong peer-focus-visible:ring-2 peer-focus-visible:ring-accent-strong peer-focus-visible:ring-offset-2" />
          <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
        </span>
        <span className="flex flex-col">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold">
            {value.confidential ? <EyeOff className="size-4 text-accent-strong" strokeWidth={1.75} aria-hidden /> : <ShieldCheck className="size-4 text-accent-strong" strokeWidth={1.75} aria-hidden />} Keep it confidential
          </span>
          <span className="text-[15px] text-ink-600">Saves only your words and where it happened. No links or quotes.</span>
        </span>
      </label>
    </div>
  );
}

function ChipGroup({ label, options, value, onToggle }: { label: string; options: string[]; value: string[]; onToggle: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-accent-ink">{label}</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((o) => (
          <Chip key={o} selected={value.includes(o)} className={value.includes(o) ? undefined : "bg-page!"} onClick={() => onToggle(o)}>
            {o}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function ProofItem({ proof, idPrefix, onChange, onRemove }: { proof: Proof; idPrefix: string; onChange: (p: Partial<Proof>) => void; onRemove: () => void }) {
  const Icon = kindIcon[proof.kind];
  const id = `${idPrefix}-${proof.kind}-${proof.id}`;
  return (
    <div className="relative flex flex-col gap-2 rounded-[var(--radius-action)] bg-accent-soft/70 p-3 pr-11">
      <button type="button" onClick={onRemove} aria-label={`Remove ${kindLabel[proof.kind].toLowerCase()}`} className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full text-accent-strong hover:bg-accent-soft">
        <X className="size-4" strokeWidth={2} aria-hidden />
      </button>
      <span className="flex items-center gap-1.5 text-[13px] font-semibold text-accent-ink">
        <Icon className="size-4" strokeWidth={1.75} aria-hidden /> {kindLabel[proof.kind]}
      </span>
      {proof.kind === "link" && <LinkInput id={id} proof={proof} onChange={onChange} />}
      {proof.kind === "quote" && (
        <>
          <textarea id={id} rows={2} placeholder={"\u201CThis saved us a week.\u201D"} value={proof.text ?? ""} onChange={(e) => onChange({ text: e.target.value })} className={clsx(inputCls, "resize-none")} aria-label="What they said" />
          <span className="text-[15px] text-accent-ink">Who said it? Role only, never a name.</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Who said it">
            {speakerRoles.map((r) => (
              <Chip key={r} selected={proof.speakerRole === r} className={proof.speakerRole === r ? undefined : "bg-page!"} onClick={() => onChange({ speakerRole: proof.speakerRole === r ? undefined : r })}>
                {r}
              </Chip>
            ))}
          </div>
        </>
      )}
      {proof.kind === "screenshot" && <ScreenshotInput id={id} proof={proof} onChange={onChange} />}
      {proof.kind === "count" && (
        <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-2">
          <input id={id} type="number" inputMode="numeric" min={1} placeholder="40" value={proof.count ?? ""} onChange={(e) => onChange({ count: e.target.value ? Math.max(0, Number(e.target.value)) : undefined })} className={clsx(inputCls, "tabular")} aria-label="How many" />
          <input type="text" placeholder="tickets closed" value={proof.unit ?? ""} onChange={(e) => onChange({ unit: e.target.value })} className={inputCls} aria-label="Of what" />
        </div>
      )}
    </div>
  );
}

function LinkInput({ id, proof, onChange }: { id: string; proof: Proof; onChange: (p: Partial<Proof>) => void }) {
  const [touched, setTouched] = useState(Boolean(proof.url)); // a link saved earlier is checked straight away
  const bad = touched && proof.url && !isUrl(proof.url);
  return (
    <>
      <input
        id={id}
        type="url"
        inputMode="url"
        placeholder="https://"
        value={proof.url ?? ""}
        onBlur={() => {
          setTimeout(() => setTouched(true), 200); // the message moves what is below it, so let the tap that left the box land first
          const url = withScheme(proof.url ?? "");
          if (url !== (proof.url ?? "") && isUrl(url)) onChange({ url });
        }}
        onChange={(e) => onChange({ url: e.target.value })}
        className={clsx(inputCls, bad && "ring-2 ring-danger")}
        aria-label="Link"
        aria-invalid={bad ? true : undefined}
      />
      {bad ? (
        <span className="text-[15px] text-danger-ink">That doesn&apos;t look like a link. Try pasting the full address.</span>
      ) : proof.url && isUrl(proof.url) ? (
        <span className="text-[15px] text-accent-ink">Linked to {hostOf(proof.url)}. It is never shared for you.</span>
      ) : null}
    </>
  );
}

function ScreenshotInput({ id, proof, onChange }: { id: string; proof: Proof; onChange: (p: Partial<Proof>) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const url = useImageUrl(proof.imageId);

  async function pick(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("That isn't an image. Try a screenshot or photo.");
      return;
    }
    setBusy(true);
    try {
      const blob = await compressImage(file);
      onChange({ imageId: await imageStore.put(blob) });
      toast("Screenshot added. It stays on this device and is never backed up or sent to the AI.");
    } catch {
      toast("Couldn't read that image. Try another one?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div role="note" className="flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-[15px] leading-snug text-warning-ink">
        <EyeOff className="mt-0.5 size-4 flex-none" strokeWidth={1.75} aria-hidden />
        <span>
          <b>Check before you add it.</b> Screenshots can show client names, customer data or internal numbers, and your employer may not allow copies outside work tools. Crop or blur private details. If it&apos;s sensitive, describe it in words and turn on <b>Keep it confidential</b> below instead.
        </span>
      </div>
      <input ref={ref} id={id} type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} aria-label="Choose a screenshot" />
      {url ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
          <img src={url} alt="Your screenshot" className="h-20 w-28 rounded-xl object-cover" />
          <button type="button" onClick={() => ref.current?.click()} className="text-[15px] font-semibold text-accent-strong">
            Replace
          </button>
        </div>
      ) : (
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="flex h-20 items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-accent bg-page text-[15px] font-semibold text-accent-strong disabled:opacity-60">
          <Camera className="size-4" strokeWidth={1.75} aria-hidden /> {busy ? "Adding…" : "Choose a screenshot"}
        </button>
      )}
    </>
  );
}
