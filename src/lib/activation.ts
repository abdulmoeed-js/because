"use client";

import { track } from "@/lib/analytics";

/**
 * Activation = the first win saved WITH a result. We note when someone first opened the app (this device),
 * and whether the activation happened in that same first session. Only flags and minutes are sent.
 */
const FIRST_SEEN = "because.firstseen.v1";
const ACTIVATED = "because.activated.v1";
const FIRST_SESSION = "because.firstsession";

export function noteVisit() {
  if (typeof window === "undefined") return;
  try {
    if (!localStorage.getItem(FIRST_SEEN)) {
      localStorage.setItem(FIRST_SEEN, new Date().toISOString());
      sessionStorage.setItem(FIRST_SESSION, "1");
    }
  } catch {
    /* storage off: skip */
  }
}

export function checkActivation(hasResult: boolean) {
  if (!hasResult || typeof window === "undefined") return;
  try {
    if (localStorage.getItem(ACTIVATED)) return;
    localStorage.setItem(ACTIVATED, new Date().toISOString());
    const first = localStorage.getItem(FIRST_SEEN);
    const minutes = first ? Math.max(0, Math.round((Date.now() - Date.parse(first)) / 60000)) : 0;
    track("activated", { first_session: sessionStorage.getItem(FIRST_SESSION) === "1", minutes });
  } catch {
    /* storage off: skip */
  }
}
