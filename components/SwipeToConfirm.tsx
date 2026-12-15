"use client";

import { useRef, useState } from "react";
import { haptic } from "@/lib/haptics";
import { ChevronRightIcon } from "./icons";

/**
 * Swipe-to-confirm pill from the reference cart. The knob tracks the finger 1:1 (pointer
 * capture, no transition while dragging); releasing past 70% of the track, or a quick flick,
 * glides it home and confirms; otherwise it springs back. Tap or Enter confirms too.
 */
export function SwipeToConfirm({ label, onConfirm, disabled }: { label: string; onConfirm: () => void; disabled?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x0: number; t0: number; x: number; moved: boolean; id: number; armed?: boolean } | null>(null);
  const [done, setDone] = useState(false);

  const max = () => (track.current && knob.current ? track.current.clientWidth - knob.current.offsetWidth - 12 : 0);
  const place = (x: number, animate: boolean) => {
    const k = knob.current;
    if (!k) return;
    k.style.transition = animate ? "transform 320ms cubic-bezier(0.23, 1, 0.32, 1)" : "none";
    k.style.transform = `translateX(${x}px)`;
    const fill = track.current?.querySelector<HTMLElement>("[data-fill]");
    if (fill) { fill.style.transition = k.style.transition.replace("transform", "opacity"); fill.style.opacity = String(Math.min(1, x / Math.max(1, max()))); }
  };
  const confirm = () => {
    if (done || disabled) return;
    setDone(true);
    haptic("tap");
    place(max(), true);
    setTimeout(onConfirm, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260);
  };

  return (
    <div ref={track} className="relative flex h-[72px] select-none items-center overflow-hidden rounded-full bg-mist p-1.5 shadow-sm">
      <div data-fill aria-hidden className="pointer-events-none absolute inset-0 rounded-full bg-lime/25 opacity-0" />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-6 pl-16 text-lg font-semibold">
        {label}
        <span aria-hidden className="swipe-hint flex text-ink/70"><ChevronRightIcon className="h-5 w-5" /><ChevronRightIcon className="-ml-3 h-5 w-5" /><ChevronRightIcon className="-ml-3 h-5 w-5" /></span>
      </span>
      <button ref={knob} type="button" aria-label={label} disabled={disabled}
        className="relative z-10 flex h-[60px] w-24 touch-none items-center justify-center rounded-full bg-ink text-mist disabled:opacity-40"
        onClick={() => { if (!drag.current?.moved) confirm(); }}
        onPointerDown={(e) => {
          if (done || disabled || drag.current) return; // ignore a second finger
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x0: e.clientX, t0: performance.now(), x: 0, moved: false, id: e.pointerId };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || e.pointerId !== d.id) return;
          const raw = e.clientX - d.x0;
          if (Math.abs(raw) > 4) d.moved = true;
          // Rubber-band past either end instead of a hard stop.
          const m = max();
          d.x = raw < 0 ? raw * 0.2 : raw > m ? m + (raw - m) * 0.2 : raw;
          place(d.x, false);
          // A light tick as the knob crosses the confirm point (and again if it comes back).
          const armed = d.x > m * 0.7;
          if (armed !== !!d.armed) { d.armed = armed; haptic("tick"); }
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || e.pointerId !== d.id) return;
          const velocity = d.x / Math.max(1, performance.now() - d.t0);
          const moved = d.moved;
          drag.current = moved ? { ...d, id: -1 } : null; // keep `moved` so the click handler ignores this tap
          if (moved) setTimeout(() => { drag.current = null; }, 0);
          if (!moved) return;
          if (d.x > max() * 0.7 || velocity > 0.6) confirm();
          else place(0, true);
        }}
        onPointerCancel={() => { drag.current = null; place(0, true); }}>
        <ChevronRightIcon className="h-6 w-6" />
      </button>
    </div>
  );
}
