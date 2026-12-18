"use client";

import { useEffect, useRef } from "react";
import { haptic } from "@/lib/haptics";
import { Portal } from "./Portal";

/**
 * Celebration after Place order: an orange wash grows out of the button that was pressed,
 * a white disc pops in with a little overshoot, the check draws itself, a ring of dots
 * bursts out and the order code rises in. ~2 s, then `onDone`. Tap to skip.
 * Reduced motion: a plain fade and a pre-drawn check.
 */
export function OrderSplash({ code, origin, message, onDone, title = "Order placed!" }: {
  code?: string; title?: string; origin: { x: number; y: number } | null; message: string; onDone: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => { if (!done.current) { done.current = true; onDone(); } };
    haptic("success");
    const x = origin?.x ?? innerWidth / 2, y = origin?.y ?? innerHeight * 0.85;
    if (reduce) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: "both" });
    } else {
      // Radius that covers the whole screen from the button.
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      el.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }],
        { duration: 650, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "both" });
    }
    const t = setTimeout(finish, reduce ? 1200 : 2300);
    return () => clearTimeout(t);
  }, [origin, onDone]);

  const dots = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return (
    <Portal>
    <div ref={root} role="status" aria-live="assertive" onClick={() => { if (!done.current) { done.current = true; onDone(); } }}
      className="order-splash fixed inset-0 z-[80] flex cursor-pointer flex-col items-center justify-center bg-pine text-mist">
      <div className="relative flex h-32 w-32 items-center justify-center">
        {dots.map((a, i) => (
          <span key={i} aria-hidden className={`splash-dot absolute h-2.5 w-2.5 rounded-full ${i % 2 ? "bg-lime" : "bg-mist"}`}
            style={{ "--dx": `${Math.cos(a) * 92}px`, "--dy": `${Math.sin(a) * 92}px` } as React.CSSProperties} />
        ))}
        <span className="splash-disc flex h-28 w-28 items-center justify-center rounded-full bg-mist text-pine shadow-xl shadow-black/15">
          <svg viewBox="0 0 52 52" className="h-14 w-14" aria-hidden>
            <path className="splash-check" d="M14 27 l8 8 l16 -18" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <p className="splash-text mt-8 text-3xl font-bold">{title}</p>
      {code && <p className="splash-text mt-2 rounded-full bg-mist/20 px-4 py-1.5 text-lg font-semibold tracking-wide" style={{ animationDelay: "820ms" }}>{code}</p>}
      <p className="splash-text mt-4 text-sm text-mist/85" style={{ animationDelay: "900ms" }}>{message}</p>
    </div>
    </Portal>
  );
}
