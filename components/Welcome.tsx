"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { MenuProduct } from "@/lib/menu-types";
import { DrinkImage } from "./DrinkImage";
import { PlusIcon } from "./icons";
import { Peso } from "./Peso";
import { Portal } from "./Portal";

export const WELCOMED_KEY = "s7-welcomed";

/**
 * First-visit welcome screen after the reference's "Get Started" phone: a mustard card with
 * the "your Coffee / your way" headline, a featured-drink carousel with a round + button,
 * page dots, a white Get Started pill and a staff sign-in link.
 */
export function Welcome({ featured, categoryOf, onStart, onPick }: {
  featured: MenuProduct[]; categoryOf: (p: MenuProduct) => string | undefined;
  onStart: () => void; onPick: (p: MenuProduct) => void;
}) {
  const [i, setI] = useState(0);
  const drink = featured[i];
  // Fade and lift away (350ms), then hand over to the menu underneath.
  const [leaving, setLeaving] = useState(false);
  const leave = (then: () => void) => { if (leaving) return; setLeaving(true); then(); };

  useEffect(() => {
    if (featured.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % featured.length), 3500);
    return () => clearInterval(t);
  }, [featured.length]);

  return (
    <Portal>
    <div role="dialog" aria-modal="true" aria-label="Welcome to Seven Coffee & Tea" data-leaving={leaving || undefined}
      className="welcome fixed inset-0 z-[60] flex justify-center bg-mist">
      <div className="flex h-full w-full max-w-md flex-col px-4 pb-6 pt-5">
        <div className="relative flex flex-1 flex-col items-center overflow-hidden rounded-[36px] bg-peach px-5 pt-6 text-ink">
          <span className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-mist">Your daily pour</span>
          <h1 className="mt-4 text-center leading-[0.9]">
            <span className="block text-[46px] text-gold">your Coffee</span>
            <span className="block text-[60px]">your way</span>
          </h1>

          {drink && (
            <>
              <DrinkImage key={drink.id} src={drink.imageUrl} name={drink.name} category={categoryOf(drink)}
                className="mt-2 w-auto flex-1 min-h-0 max-h-[46vh] animate-[fadein_0.5s_ease]" />
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-full bg-mist/60 py-2 pl-6 pr-2 text-ink backdrop-blur">
                <span className="truncate font-medium">{drink.name}</span>
                <span className="flex items-center gap-3">
                  <Peso value={drink.sizes[0].price} className="text-xl font-bold" />
                  <button onClick={() => leave(() => onPick(drink))} aria-label={`Add ${drink.name}`}
                    className="press flex h-14 w-14 items-center justify-center rounded-full bg-ink text-mist">
                    <PlusIcon className="h-6 w-6" />
                  </button>
                </span>
              </div>
            </>
          )}
        </div>

        {featured.length > 1 && (
          <div className="my-6 flex items-center justify-center gap-2" role="tablist" aria-label="Featured drinks">
            {featured.map((p, n) => (
              <button key={p.id} role="tab" aria-selected={n === i} aria-label={p.name} onClick={() => setI(n)}
                className={`h-2.5 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-in-out)] ${n === i ? "w-2.5 bg-ink" : "w-8 bg-ink/40"}`} />
            ))}
          </div>
        )}

        <button onClick={() => leave(onStart)} className="btn-primary w-full">Get Started</button>
        <p className="mt-4 text-center text-sm text-muted">
          Have an account? <Link href="/login" className="font-semibold text-ink">Sign in</Link>
        </p>
      </div>
    </div>
    </Portal>
  );
}
