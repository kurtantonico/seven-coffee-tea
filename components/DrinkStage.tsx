"use client";

import { useEffect, useRef } from "react";
import { addonKind, type AddonKind, type Particle } from "@/lib/drink-stage";
import type { MenuAddon } from "@/lib/menu-types";
import { AddonIcon } from "./AddonIcon";
import { DrinkImage } from "./DrinkImage";

export type StackItem = { addon: MenuAddon; leaving?: boolean };
export type ShowerRun = { key: number; addon: MenuAddon; kind: AddonKind; particles: Particle[] };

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
 * were added shower into the cup, then sit in a little stack on the photo.
 */
export function DrinkStage({ src, name, word, category, tile, scale, stack, showers, cupRef, squashRef, children }: {
  src: string | null; name: string; word: string; category?: string; tile: string; scale: number; stack: StackItem[]; showers: ShowerRun[];
  cupRef: React.RefObject<HTMLDivElement | null>; squashRef: React.RefObject<HTMLDivElement | null>;
  children?: React.ReactNode;
}) {
  const added = stack.filter((s) => !s.leaving).map((s) => s.addon.name);
  return (
    <div className={`relative flex h-60 items-end justify-center overflow-hidden pb-3 ${tile}`}>
      {/* The drink's first word, huge and soft white behind the cup, sliding in from both sides. */}
      <div aria-hidden className="display pointer-events-none absolute inset-0 select-none overflow-hidden pt-2 text-[128px] font-extrabold leading-[0.82] tracking-[-0.04em] text-mist/55">
        <div className="stage-word -ml-3 whitespace-nowrap">{word}</div>
        <div className="stage-word -ml-12 whitespace-nowrap" style={{ "--d": "70ms", "--from": "24px" } as React.CSSProperties}>{word}</div>
      </div>
      <div ref={cupRef} className="drink-cup" style={{ "--cup": scale } as React.CSSProperties}>
        <div ref={squashRef} className="drink-squash">
          <DrinkImage src={src} name={name} category={category} className="h-44 w-auto" />
        </div>
      </div>
      {showers.map((sh) => <Shower key={sh.key} shower={sh} />)}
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

/** A burst of add-on pieces raining into the cup (pearls, cream puffs, coffee drops…). */
export function Shower({ shower }: { shower: ShowerRun }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const { width: w, height: h } = el.getBoundingClientRect();
    const anims = Array.from(el.children).map((node, i) => {
      const p = shower.particles[i];
      const dx = ((p.endX - p.x) / 100) * w, dy = h * 0.5;
      return (node as HTMLElement).animate([
        { transform: `translate(0, 0) scale(0.6) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${dx * 0.1}px, ${dy * 0.08}px) scale(${p.size}) rotate(${p.spin * 0.1}deg)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${dx * 0.85}px, ${dy * 0.82}px) scale(${p.size}) rotate(${p.spin * 0.8}deg)`, opacity: 1, offset: 0.82 },
        { transform: `translate(${dx}px, ${dy}px) scale(${p.size * 0.6}) rotate(${p.spin}deg)`, opacity: 0 },
      ], { duration: p.duration, delay: p.delay, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "both" }); // falls faster as it drops
    });
    return () => anims.forEach((a) => a.cancel());
  }, [shower]);
  return (
    <div ref={box} aria-hidden className="pointer-events-none absolute inset-0">
      {shower.particles.map((p, i) => (
        <span key={i} className={`shower-piece shower-${shower.kind}`} style={{ left: `${p.x}%` }} />
      ))}
    </div>
  );
}
