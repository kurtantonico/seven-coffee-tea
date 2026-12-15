"use client";

import type { Menu, MenuProduct } from "@/lib/menu-types";
import { DrinkImage } from "./DrinkImage";

/**
 * Small swipeable promo banners (snap scrolling), placed between the category chips and the
 * menu. Each one jumps somewhere useful: a category or a specific drink.
 */
export function AdStrip({ menu, open, onCategory, onProduct }: {
  menu: Menu; open: boolean; onCategory: (name: string) => void; onProduct: (p: MenuProduct) => void;
}) {
  const all = menu.categories.flatMap((c) => c.products);
  const find = (name: string) => all.find((p) => p.name === name);
  const ads = [
    { title: "New: Refreshers", body: "Watermelon Lemonade, berries & more", tone: "bg-blush", drink: find("Watermelon Lemonade"), go: () => onCategory("Refreshers") },
    { title: "Barista's pick", body: "Salty Cream Matcha, creamy & bright", tone: "bg-olive", drink: find("Salty Cream Matcha"), go: () => { const p = find("Salty Cream Matcha"); if (p) onProduct(p); } },
    { title: "Bulk orders", body: "10–30 cups · book 2 hrs ahead", tone: "bg-sky", drink: find("Caramel Macchiato"), go: () => onCategory("Coffee") },
    { title: open ? "Pay with GCash" : "Schedule ahead", body: open ? "Online checkout or scan the QR" : "Order now, pick up when we open", tone: "bg-lime", drink: find("Oreo Milo Lava"), go: () => onCategory("Frappe") },
  ];
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none]" aria-label="Promotions">
      {ads.map((a) => (
        <button key={a.title} type="button" onClick={a.go}
          className={`press relative flex h-24 w-[72%] shrink-0 snap-start items-center overflow-hidden rounded-3xl pl-4 text-left text-mist sm:w-64 ${a.tone}`}>
          <span className="relative z-10 max-w-[62%]">
            <span className="block text-sm font-bold">{a.title}</span>
            <span className="mt-0.5 block text-xs leading-snug text-mist/80">{a.body}</span>
          </span>
          {a.drink && (
            <DrinkImage src={a.drink.imageUrl} name={a.drink.name} className="absolute -bottom-3 -right-2 h-28 w-auto rotate-6" />
          )}
        </button>
      ))}
    </div>
  );
}
