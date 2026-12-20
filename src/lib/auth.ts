"use client";

import { useSyncExternalStore } from "react";
import { authEnabled, supabaseBrowser } from "./supabase";

/**
 * Who is signed in. "off" means accounts aren't switched on for this deployment yet,
 * so the app keeps everything on the device as before.
 */
export type AuthState =
  | { status: "off" }
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; userId: string; email: string; createdAt: string };

let state: AuthState = authEnabled ? { status: "loading" } : { status: "off" };
const listeners = new Set<() => void>();
let started = false;

const set = (next: AuthState) => {
  state = next;
  listeners.forEach((l) => l());
};

function start() {
  if (started || !authEnabled || typeof window === "undefined") return;
  started = true;
  const sb = supabaseBrowser();
  sb.auth.onAuthStateChange((_event, session) => {
    const u = session?.user;
    set(u ? { status: "in", userId: u.id, email: u.email ?? "", createdAt: u.created_at } : { status: "out" });
  });
}

export const authStore = {
  get: () => state,
  subscribe(l: () => void) {
    start();
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

const SERVER: AuthState = authEnabled ? { status: "loading" } : { status: "off" };
export const useAuth = () => useSyncExternalStore(authStore.subscribe, authStore.get, () => SERVER);

/** Where to come back to after a link or Google sign-in. Only same-site paths. */
export function safeNext(next: string | null | undefined, fallback = "/") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

export async function signOut() {
  await supabaseBrowser().auth.signOut();
}
