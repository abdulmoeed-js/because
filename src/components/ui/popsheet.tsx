"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { X } from "lucide-react";
import clsx from "clsx";
import { useTablet, useVisibleArea } from "@/lib/use-media";
import { spring } from "@/lib/motion";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

type Props = { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; className?: string; /** A dialog in the middle of the screen from tablet up, for forms that belong to no button. */ modal?: boolean };

/**
 * One panel, two shapes: a bottom sheet on phones, a popover under its button from tablet up.
 * Put it inside a `relative` wrapper together with its button. Esc, tapping outside or dragging the
 * sheet down closes it, and focus goes back to the button. A field marked data-autofocus gets focus first.
 */
export function Popsheet(props: Props) {
  const tablet = useTablet() && !props.modal;
  const panel = <AnimatePresence>{props.open && <Panel key={tablet ? "pop" : "sheet"} {...props} tablet={tablet} />}</AnimatePresence>;
  if (tablet) return panel;
  return typeof document === "undefined" ? null : createPortal(panel, document.body);
}

function Panel({ onClose, title, children, footer, className, tablet, modal }: Props & { tablet: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const area = useVisibleArea();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const panel = ref.current;
    (panel?.querySelector<HTMLElement>("[data-autofocus]") ?? panel)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab" || tablet || !panel) return;
      // Keep Tab inside the sheet while it covers the page.
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panel)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (tablet && !panel?.parentElement?.contains(e.target as Node)) close.current();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    const overflow = document.documentElement.style.overflow;
    if (!tablet) document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      document.documentElement.style.overflow = overflow;
      // Only when focus was still in here: tapping another control keeps its focus.
      if (!panel || panel.contains(document.activeElement) || document.activeElement === document.body) opener?.focus({ preventScroll: true });
    };
  }, [tablet]);

  const head = (
    <div className="flex items-center justify-between gap-3 pl-5 pr-3 pt-2 tablet:pt-3">
      <h2 className="text-[19px] font-bold text-ink tablet:text-[17px]">{title}</h2>
      <button type="button" aria-label="Close" onClick={onClose} className="flex size-11 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-chip">
        <X className="size-5" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
  const foot = footer && <div className="flex items-center gap-2 border-t border-line px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] tablet:pb-4">{footer}</div>;

  if (tablet)
    return (
      <motion.div
        ref={ref}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        initial={{ opacity: 0, y: -8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={spring}
        className={clsx("absolute right-0 top-[calc(100%+8px)] z-20 flex w-[min(440px,calc(100vw-80px))] origin-top-right flex-col gap-2 rounded-[var(--radius-card)] bg-page shadow-[0_0_0_1px_var(--color-line),0_20px_50px_rgba(75,42,156,0.20)] outline-none print:hidden", className)}
      >
        {head}
        <div className="px-5 pb-5">{children}</div>
        {foot}
      </motion.div>
    );

  return (
    <div style={area ? { top: area.top, height: area.height, bottom: "auto" } : undefined} className={clsx("fixed inset-0 z-50 flex items-end print:hidden", modal && "tablet:items-center tablet:justify-center tablet:p-6")}>
      <motion.div aria-hidden onClick={onClose} className="fixed inset-0 bg-accent-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        drag="y"
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.8 }}
        onDragEnd={(_, i) => (i.offset.y > 80 || i.velocity.y > 500) && onClose()}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={spring}
        className={clsx("relative flex w-full flex-col rounded-t-[28px] bg-page outline-none", area ? "max-h-full" : "max-h-[88dvh]", modal && "tablet:max-w-[600px] tablet:rounded-[28px] tablet:pt-3", className)}
      >
        <div aria-hidden onPointerDown={(e) => drag.start(e)} className="flex h-6 flex-none tablet:hidden cursor-grab touch-none items-center justify-center">
          <span className="h-1 w-10 rounded-full bg-accent" />
        </div>
        {head}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-3">{children}</div>
        {foot}
      </motion.div>
    </div>
  );
}
