"use client";

import { useEffect, useRef, useState } from "react";
import type { Menu, MenuProduct } from "@/lib/menu-types";
import { DrinkImage } from "./DrinkImage";

/**
 * Full-width promo slides (no padding, no rounding) between the category chips and the menu.
 * Swipe with snap, or let them glide on their own every 4.5 s; touching pauses the glide.
 * Each slide jumps somewhere useful: a category or a specific drink.
 */
export function AdStrip({ menu, open, onCategory, onProduct }: {
  menu: Menu; open: boolean; onCategory: (name: string) => void; onProduct: (p: MenuProduct) => void;
}) {
  const all = menu.categories.flatMap((c) => c.products);
  const find = (name: string) => all.find((p) => p.name === name);
  const ads = [
    { title: "New: Refreshers", body: "Watermelon Lemonade, berries & more", tone: "bg-blush", drink: find("Watermelon Lemonade"), go: () => onCategory("Refreshers") },
    { title: "Barista's pick", body: "Salty Cream Matcha — creamy and bright", tone: "bg-lavender", drink: find("Salty Cream Matcha"), go: () => { const p = find("Salty Cream Matcha"); if (p) onProduct(p); } },
    { title: "Bulk orders", body: "10–30 cups · book 2 hours ahead", tone: "bg-sky", drink: find("Caramel Macchiato"), go: () => onCategory("Coffee") },
    { title: open ? "Pay with GCash" : "Schedule ahead", body: open ? "Online checkout or scan the QR" : "Order now, pick up when we open", tone: "bg-peach", drink: find("Oreo Milo Lava"), go: () => onCategory("Frappe") },
  ];

  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);

  // Follow the swipe: the slide nearest the left edge is the current one.
  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };
  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  useEffect(() => {
    const t = setInterval(() => {
      const el = track.current;
      if (!el || paused.current || document.hidden) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % ads.length;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
    }, 4500);
    return () => clearInterval(t);
  }, [ads.length]);

  return (
    <div className="relative -mx-4" aria-roledescription="carousel" aria-label="Promotions">
      <div ref={track} onScroll={onScroll}
        onPointerDown={() => { paused.current = true; }} onPointerUp={() => { setTimeout(() => { paused.current = false; }, 4000); }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ads.map((a, i) => (
          <button key={a.title} type="button" onClick={a.go} aria-label={`${a.title}: ${a.body}`} aria-hidden={i !== index}
            tabIndex={i === index ? 0 : -1}
            className={`relative flex h-28 w-full shrink-0 snap-start snap-always items-center overflow-hidden px-5 text-left text-ink ${a.tone}`}>
            <span className="relative z-10 max-w-[60%]">
              <span className="block text-xl font-bold">{a.title}</span>
              <span className="mt-1 block text-xs leading-snug text-ink/70">{a.body}</span>
            </span>
            {a.drink && <DrinkImage src={a.drink.imageUrl} name={a.drink.name} className="absolute -bottom-4 right-4 h-36 w-auto rotate-6" />}
          </button>
        ))}
      </div>
      <div className="pointer-events-none absolute bottom-2 left-5 flex gap-1.5">
        {ads.map((a, i) => (
          <button key={a.title} type="button" aria-label={`Show ${a.title}`} onClick={() => goTo(i)}
            className={`pointer-events-auto h-1.5 rounded-full bg-ink transition-[width,opacity] duration-300 ease-[var(--ease-in-out)] ${i === index ? "w-5 opacity-90" : "w-1.5 opacity-40"}`} />
        ))}
      </div>
    </div>
  );
}
