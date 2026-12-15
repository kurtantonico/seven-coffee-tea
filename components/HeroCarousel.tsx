"use client";

import { useEffect, useRef } from "react";
import type { MenuProduct } from "@/lib/menu-types";
import { DrinkImage } from "./DrinkImage";
import { BasketIcon } from "./icons";
import { HeartButton, pop } from "./ProductTile";
import { Peso } from "./Peso";

/**
 * Cover-flow carousel from the reference's home screen: the centred card is full size, its
 * neighbours peek in smaller and dimmer. Scale and opacity follow the scroll position directly
 * (finger-tracked, so it stays live under reduced motion too); snap does the settling.
 */
export function HeroCarousel({ products, tileFor, categoryOf, onOpen, onQuickAdd }: {
  products: MenuProduct[]; tileFor: (i: number) => string; categoryOf: (p: MenuProduct) => string | undefined;
  onOpen: (p: MenuProduct, tile: string) => void; onQuickAdd: (p: MenuProduct) => void;
}) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      for (const card of Array.from(el.children) as HTMLElement[]) {
        const inner = card.firstElementChild as HTMLElement | null;
        if (!inner) continue;
        const d = Math.min(1, Math.abs(card.offsetLeft + card.offsetWidth / 2 - mid) / card.offsetWidth);
        inner.style.transform = `scale(${1 - d * 0.12})`;
        inner.style.opacity = String(1 - d * 0.45);
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, [products]);

  return (
    <div ref={track} className="-mx-4 flex snap-x snap-mandatory overflow-x-auto px-[11%] pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-roledescription="carousel" aria-label="Featured drinks">
      {products.map((p, i) => {
        const tile = tileFor(i);
        return (
          <div key={p.id} className="w-[78%] shrink-0 snap-center px-1.5">
            <div className={`relative flex h-[400px] cursor-pointer flex-col overflow-hidden rounded-[36px] p-6 will-change-transform ${tile}`}
              role="button" tabIndex={0} aria-label={p.name} onClick={() => onOpen(p, tile)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(p, tile); } }}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[32px] font-bold leading-[1.05] tracking-tight">{p.name}</h3>
                <HeartButton id={p.id} name={p.name} className="h-11 w-11 shrink-0" />
              </div>
              <span className="mt-3 w-fit rounded-full bg-mist px-3 py-1 text-xs font-semibold">{categoryOf(p) ?? "Drink"}</span>
              <DrinkImage src={p.imageUrl} name={p.name} category={categoryOf(p)} className="pointer-events-none absolute -right-6 bottom-16 h-64 w-auto rotate-[8deg]" />
              <div className="mt-auto flex items-center justify-between rounded-full bg-mist/55 py-1.5 pl-5 pr-1.5 backdrop-blur-md">
                <Peso value={p.sizes[0].price} className="text-lg font-semibold" />
                <button type="button" aria-label={`Add ${p.name} to basket`}
                  onClick={(e) => { e.stopPropagation(); onQuickAdd(p); pop(e.currentTarget, 1.15); }}
                  className="press flex h-14 w-16 items-center justify-center rounded-full bg-ink text-mist"><BasketIcon className="h-6 w-6" /></button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
