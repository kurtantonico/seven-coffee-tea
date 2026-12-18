"use client";

import { useCallback, useEffect, useState } from "react";
import { CloseIcon } from "./icons";
import { Portal } from "./Portal";

/**
 * Bottom sheet: slides up (380ms drawer curve), slides back down (240ms) before it unmounts.
 * Drawn into <body> so an animated or clipped parent can't trap the backdrop or hide the panel.
 * Closes on the backdrop, the close button or Escape. `children` may be a render function
 * that receives `close`, for choices that should dismiss the sheet once picked.
 */
export function BottomSheet({ title, onClose, children, footer, label }: {
  title?: string; label?: string; onClose: () => void;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  footer?: React.ReactNode | ((close: () => void) => React.ReactNode);
}) {
  const [closing, setClosing] = useState(false);
  // Slide down (240ms), then unmount. Only the first close schedules the unmount.
  const close = useCallback(() => {
    setClosing((was) => { if (!was) setTimeout(onClose, 250); return true; });
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [close]);

  const render = (n: typeof children) => (typeof n === "function" ? n(close) : n);

  return (
    <Portal>
    <div role="dialog" aria-modal="true" aria-label={label ?? title} data-closing={closing || undefined}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/60">
      <div className="sheet-panel flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-mist">
        <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-ink/20" />
        {title && (
          <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-3">
            <h2 className="text-xl">{title}</h2>
            <button type="button" onClick={close} aria-label="Close" className="press flex h-10 w-10 items-center justify-center rounded-full bg-card">
              <CloseIcon />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{render(children)}</div>
        {footer && <div className="shrink-0 border-t border-ink/5 bg-mist p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{render(footer)}</div>}
      </div>
    </div>
    </Portal>
  );
}
