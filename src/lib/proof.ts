"use client";

import { useEffect, useState } from "react";
import { features } from "./features";
import type { Proof, ProofContext, ProofKind, ProofType } from "./types";

/** Everything the proof editor edits on one entry. */
export type ProofDraft = { proofs: Proof[]; context: ProofContext; confidential: boolean; proofType?: ProofType };
export const emptyDraft = (): ProofDraft => ({ proofs: [], context: {}, confidential: false });

export const kindLabel: Record<ProofKind, string> = { link: "Link", quote: "Quote", screenshot: "Screenshot", count: "Count" };
/** Proof kinds that can reveal employer data, so confidential mode drops them. */
export const sensitiveKinds: ProofKind[] = ["link", "quote", "screenshot"];

export const speakerRoles = ["Manager", "Teammate", "Client", "Customer", "Another team", "Leadership"];
export const wherePlaces = ["Meeting", "Email", "Chat", "Call", "In person", "Document"];

export const newProof = (kind: ProofKind): Proof => ({ id: crypto.randomUUID(), kind });

export function isFilled(p: Proof) {
  if (p.kind === "link") return Boolean(p.url && isUrl(withScheme(p.url)));
  if (p.kind === "quote") return Boolean(p.text?.trim());
  if (p.kind === "screenshot") return Boolean(p.imageId);
  return typeof p.count === "number" && p.count > 0;
}

/** A link someone typed that isn't an address, so the form can ask them to fix it. Confidential wins drop links anyway. */
export const hasBadLink = (d: ProofDraft) => !d.confidential && d.proofs.some((p) => p.kind === "link" && Boolean(p.url?.trim()) && !isFilled(p));

/** Browsers turn "https://ticket 42" into an address by encoding the spaces, so words are ruled out first. */
export function isUrl(s: string) {
  if (/\s/.test(s.trim())) return false;
  try {
    const u = new URL(s.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
/** Adds https:// to a pasted address that has none, like "docs.google.com/abc". */
export const withScheme = (s: string) => {
  const t = s.trim();
  return !/^https?:\/\//i.test(t) && /^[^\s/]+\.[^\s/]+/.test(t) ? `https://${t}` : t;
};
export const hostOf = (s: string) => {
  try {
    return new URL(s).hostname.replace(/^www\./, "");
  } catch {
    return s;
  }
};

/**
 * Clean a draft for saving: drop empty items, and sensitive ones in confidential mode.
 * With the proof type chooser switched off, the app sets the type from the words (the user can still change it).
 */
export function finalizeDraft(d: ProofDraft, text?: { did: string; result: string }) {
  const proofs = d.proofs
    .filter(isFilled)
    .filter((p) => !(d.confidential && sensitiveKinds.includes(p.kind)))
    .map((p) => (p.kind === "link" ? { ...p, url: withScheme(p.url!) } : p));
  const context = { where: d.context.where, seenBy: d.context.seenBy?.length ? d.context.seenBy : undefined };
  const proofType = d.proofType ?? (!features.proofTypePicker && text ? suggestProofType(text.did, text.result, proofs) : undefined);
  return { proofs, context, confidential: d.confidential, proofType, proofHints: proofs.map((p) => kindLabel[p.kind]) };
}

/**
 * Suggest one of the five proof types from what the person wrote. Plain keyword rules,
 * free to run and easy to explain; the person always picks.
 */
export function suggestProofType(did: string, result: string, proofs: Proof[]): ProofType | undefined {
  const t = `${did} ${result}`.toLowerCase();
  if (proofs.some((p) => p.kind === "quote" && p.text?.trim())) return "their_words";
  if (/\b(prevent|avoid|didn'?t|did not|no longer|stopped|caught|saved us|before it|risk)/.test(t)) return "prevented";
  if (/\b(decid|decision|chose|approved|agreed|plan(ned)?|went with|picked)/.test(t)) return "decision";
  if (/\b(shared|rolled out|adopted|another team|other teams|now uses?|reused|template|spread)/.test(t)) return "reached";
  if (proofs.some((p) => p.kind === "count") || /\b(\d+|every|daily|weekly|each|times)\b/.test(t)) return "how_often";
  if (/\b(thank|said|praised|feedback|happy)/.test(t)) return "their_words";
  return undefined;
}

/* Screenshots stay on this device (IndexedDB) until sign-up moves storage to the cloud. */
const DB = "because-proof";
const STORE = "images";
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export const imageStore = {
  async put(blob: Blob): Promise<string> {
    const id = crypto.randomUUID();
    const d = await db();
    await new Promise<void>((resolve, reject) => {
      const tx = d.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return id;
  },
  async get(id: string): Promise<Blob | undefined> {
    const d = await db();
    return new Promise((resolve, reject) => {
      const req = d.transaction(STORE).objectStore(STORE).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
  },
};

/** Shrink a photo to at most 1600 px on its long side, as JPEG, before storing it. */
export async function compressImage(file: File, max = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.82));
}

export function useImageUrl(id?: string) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!id) return;
    let alive = true;
    let made: string | undefined;
    imageStore.get(id).then((b) => {
      if (alive && b) {
        made = URL.createObjectURL(b);
        setUrl(made);
      }
    });
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id]);
  return id ? url : undefined;
}
