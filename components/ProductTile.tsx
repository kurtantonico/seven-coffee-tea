"use client";

import { useRef } from "react";
import type { CartItem } from "@/lib/cart";
import { useFavorites } from "@/lib/favorites";
import type { MenuProduct } from "@/lib/menu-types";
import { DrinkImage } from "./DrinkImage";
import { BasketIcon, HeartIcon } from "./icons";
import { Peso } from "./Peso";

/** The default size, ready for a one-tap add from a tile or the carousel. */
export function quickItem(p: MenuProduct): CartItem {
  const s = p.sizes.find((x) => x.isDefault) ?? p.sizes[0];
  return { productId: p.id, sizeId: s.id, addonIds: [], qty: 1, name: p.name, sizeName: s.name, unitPrice: s.price, addonNames: [] };
}

/** Pops an element once, for confirming a tap (respects reduced motion). */
export function pop(el: Element | null, scale = 1.25) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate([{ transform: "scale(1)" }, { transform: `scale(${scale})` }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
}

export function HeartButton({ id, name, className = "" }: { id: string; name: string; className?: string }) {
  const { has, toggle } = useFavorites();
  const ref = useRef<HTMLButtonElement>(null);
  const on = has(id);
  return (
    <button ref={ref} type="button" aria-pressed={on} aria-label={on ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      onClick={(e) => { e.stopPropagation(); toggle(id); if (!on) pop(ref.current, 1.3); }}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-mist shadow-sm transition-colors duration-200 ${on ? "text-lime" : "text-ink"} ${className}`}>
      <HeartIcon filled={on} className="h-5 w-5" />
    </button>
  );
}

/** Pastel menu tile (Explore, Favorites, search): name, size chip, photo, price pill + basket. */
export function ProductTile({ p, tile, category, tall, onOpen, onQuickAdd, style, className = "" }: {
  p: MenuProduct; tile: string; category?: string; tall?: boolean; style?: React.CSSProperties; className?: string;
  onOpen: () => void; onQuickAdd: () => void;
}) {
  const addRef = useRef<HTMLButtonElement>(null);
  return (
    <div style={style} className={`press relative flex cursor-pointer flex-col overflow-hidden rounded-[28px] p-4 ${tile} ${tall ? "min-h-72" : "min-h-60"} ${className}`}
      onClick={onOpen} role="button" tabIndex={0} aria-label={p.name} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-lg font-bold leading-tight">{p.name}</span>
        <HeartButton id={p.id} name={p.name} className="-mr-1 -mt-1 h-9 w-9 shrink-0" />
      </div>
      <span className="mt-2 w-fit rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold">{p.sizes.length > 1 ? `${p.sizes.length} sizes` : p.sizes[0].name}</span>
      <DrinkImage src={p.imageUrl} name={p.name} category={category} className="mx-auto my-2 w-[78%] flex-1 object-contain" />
      <div className="mt-auto flex items-center justify-between rounded-full bg-mist/60 py-1 pl-4 pr-1 backdrop-blur">
        <Peso value={p.sizes[0].price} className="text-sm font-semibold" />
        <button ref={addRef} type="button" aria-label={`Add ${p.name} to basket`}
          onClick={(e) => { e.stopPropagation(); onQuickAdd(); pop(addRef.current, 1.18); }}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-mist"><BasketIcon className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
