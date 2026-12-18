"use client";

import { useEffect, useRef } from "react";
import { addonKind } from "@/lib/drink-stage";
import type { MenuAddon } from "@/lib/menu-types";
import { AddonIcon } from "./AddonIcon";
import { DrinkImage } from "./DrinkImage";
import { Portal } from "./Portal";

export type StackItem = { addon: MenuAddon; leaving?: boolean };
export type Flight = { key: number; addon: MenuAddon; x: number; y: number };

const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Squash-and-stretch on the cup. Called from tap handlers (not effects) so it plays once per
 * tap; a new tap cancels the last one instead of queueing.
 */
export function squash(el: HTMLElement | null, strength: "soft" | "land") {
  if (!el || reduced()) return;
  el.getAnimations().forEach((a) => a.cancel());
  const [x, y] = strength === "land" ? [1.07, 0.9] : [1.04, 0.95];
  el.animate([
    { transform: "scale(1, 1)" },
    { transform: `scale(${x}, ${y})`, offset: 0.3 },
    { transform: `scale(${2 - x + 0.01}, ${2 - y - 0.02})`, offset: 0.62 },
    { transform: "scale(1, 1)" },
  ], { duration: strength === "land" ? 440 : 360, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
}

/**
 * The drink photo in the options sheet. The cup springs to the picked size, and add-ons that
 * landed sit in a little stack on the photo.
 */
export function DrinkStage({ src, name, category, tile, scale, stack, cupRef, squashRef, children }: {
  src: string | null; name: string; category?: string; tile: string; scale: number; stack: StackItem[];
  cupRef: React.RefObject<HTMLDivElement | null>; squashRef: React.RefObject<HTMLDivElement | null>;
  children?: React.ReactNode;
}) {
  const added = stack.filter((s) => !s.leaving).map((s) => s.addon.name);
  return (
    <div className={`relative flex h-60 items-end justify-center overflow-hidden pb-3 ${tile}`}>
      <div ref={cupRef} className="drink-cup" style={{ "--cup": scale } as React.CSSProperties}>
        <div ref={squashRef} className="drink-squash">
          <DrinkImage src={src} name={name} category={category} className="h-44 w-auto" />
        </div>
      </div>
      <ul aria-hidden className="absolute left-3 top-3 flex flex-col gap-1.5">
        {stack.map((s) => (
          <li key={s.addon.id} data-leaving={s.leaving || undefined}
            className="addon-badge flex h-9 w-9 items-center justify-center rounded-full bg-mist text-ink shadow-md shadow-ink/10 ring-1 ring-ink/5">
            <AddonIcon kind={addonKind(s.addon.name)} />
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">{added.length ? `Added: ${added.join(", ")}` : ""}</p>
      {children}
    </div>
  );
}

/** An add-on's icon flying in an arc from its checkbox into the cup. */
export function FlyingAddon({ flight, cupRef, onLand }: {
  flight: Flight; cupRef: React.RefObject<HTMLDivElement | null>; onLand: (key: number) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const land = useRef(onLand);
  useEffect(() => { land.current = onLand; }, [onLand]);
  useEffect(() => {
    const node = el.current, cup = cupRef.current;
    if (!node || !cup) { land.current(flight.key); return; }
    const r = cup.getBoundingClientRect();
    const dx = r.left + r.width / 2 - flight.x, dy = r.top + r.height * 0.42 - flight.y;
    const lift = Math.min(110, Math.abs(dy) * 0.35 + 40);
    const at = (t: number, s: number) =>
      `translate(-50%, -50%) translate(${dx * t}px, ${dy * t - lift * 4 * t * (1 - t)}px) scale(${s})`;
    const a = node.animate([
      { transform: at(0, 0.7), opacity: 0 },
      { transform: at(0.12, 1.08), opacity: 1, offset: 0.12 },
      { transform: at(0.5, 1), offset: 0.5 },
      { transform: at(0.85, 0.7), opacity: 1, offset: 0.85 },
      { transform: at(1, 0.35), opacity: 0 },
    ], { duration: 620, easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)", fill: "forwards" });
    a.onfinish = () => land.current(flight.key);
    return () => a.cancel();
  }, [flight, cupRef]);
  return (
    <Portal>
      <div ref={el} aria-hidden style={{ left: flight.x, top: flight.y }}
        className="pointer-events-none fixed z-[70] flex h-10 w-10 items-center justify-center rounded-full bg-mist text-ink opacity-0 shadow-lg shadow-ink/20 ring-1 ring-ink/5">
        <AddonIcon kind={addonKind(flight.addon.name)} />
      </div>
    </Portal>
  );
}
