"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** True while the media query matches. False during prerender. */
export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
/** Tablet widths and up, where panels open next to their button instead of as a bottom sheet. */
export const useTablet = () => useMedia("(min-width: 768px)");
/** Laptop widths. */
export const useWide = () => useMedia("(min-width: 1024px)");

const isTextField = (el: Element | null) =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "range", "file"].includes(el.type));

/**
 * True while an on-screen keyboard is up: a text field has focus and the visible height has dropped by
 * more than a quarter since this width was first seen. (A browser bar sliding away is far smaller than that.)
 */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let width = window.innerWidth;
    let tallest = vv.height;
    const check = () => {
      if (window.innerWidth !== width) {
        width = window.innerWidth;
        tallest = vv.height;
      }
      const height = vv.height * vv.scale; // pinch zoom is not a keyboard
      tallest = Math.max(tallest, height);
      setOpen(isTextField(document.activeElement) && height < tallest * 0.75);
    };
    vv.addEventListener("resize", check);
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", check);
    return () => {
      vv.removeEventListener("resize", check);
      document.removeEventListener("focusin", check);
      document.removeEventListener("focusout", check);
    };
  }, []);
  return open;
}

/** The part of the screen above the on-screen keyboard, or null when nothing covers the page. */
export function useVisibleArea() {
  const [area, setArea] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const check = () => setArea(vv.scale === 1 && window.innerHeight - vv.height > 80 ? { top: vv.offsetTop, height: vv.height } : null);
    check();
    vv.addEventListener("resize", check);
    vv.addEventListener("scroll", check);
    return () => {
      vv.removeEventListener("resize", check);
      vv.removeEventListener("scroll", check);
    };
  }, []);
  return area;
}
