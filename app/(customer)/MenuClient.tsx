"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AdStrip } from "@/components/AdStrip";
import { BasketBar } from "@/components/BasketBar";
import { DrinkImage } from "@/components/DrinkImage";
import { BagIcon, BellIcon, FrappeIcon, HotCupIcon, IcedCupIcon, SearchIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { ProductSheet } from "@/components/ProductSheet";
import { Welcome, WELCOMED_KEY } from "@/components/Welcome";
import { useCart } from "@/lib/cart";
import type { Menu, MenuProduct } from "@/lib/menu-types";

function readWelcomed(): boolean {
  try { return !!localStorage.getItem(WELCOMED_KEY); } catch { return true; }
}
const reducedMotion = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Tile colours alternate like the reference's "Recommended for you" cards. */
export const TILES = ["bg-blush", "bg-olive", "bg-lime"] as const;

const CATEGORY_LOOK: Record<string, { icon: typeof HotCupIcon; circle: string }> = {
  Coffee: { icon: HotCupIcon, circle: "bg-brand" },
  "Milk tea": { icon: IcedCupIcon, circle: "bg-sky" },
  Refreshers: { icon: IcedCupIcon, circle: "bg-blush" },
  Frappe: { icon: FrappeIcon, circle: "bg-lime" },
};

/**
 * One long menu, food-delivery style: pinned category chips that follow your scroll
 * (scroll-spy) and glide to a section on tap, small ad banners between the chips and the
 * drinks, and a "View basket" bar once something is in the cart.
 */
export function MenuClient({ menu, open, greeting }: { menu: Menu; open: boolean; greeting: string }) {
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<{ product: MenuProduct; tile: string } | null>(null);
  const [active, setActive] = useState(menu.categories[0]?.id);
  const { add } = useCart();

  // First-visit welcome, then a one-time staggered reveal of the menu underneath.
  const seen = useSyncExternalStore(() => () => {}, readWelcomed, () => true);
  const [dismissed, setDismissed] = useState(false);
  const welcome = !seen && !dismissed;
  const [revealing, setRevealing] = useState(false);
  const finishWelcome = () => {
    try { localStorage.setItem(WELCOMED_KEY, "1"); } catch { /* ignore */ }
    setRevealing(true);
    setTimeout(() => setDismissed(true), 350);
  };
  const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
  const featured = useMemo(() => menu.categories.map((c) => c.products[0]).filter(Boolean), [menu]);
  const catName = (id: string) => menu.categories.find((c) => c.id === id)?.name;

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () => (q ? menu.categories.flatMap((c) => c.products).filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q)) : []),
    [q, menu],
  );

  // Scroll-spy: the chip of the section crossing the top band is the active one.
  const sections = useRef(new Map<string, HTMLElement>());
  const chips = useRef(new Map<string, HTMLElement>());
  useEffect(() => {
    if (q) return;
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id.replace("cat-", ""));
    }, { rootMargin: "-96px 0px -65% 0px" });
    sections.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [q, menu]);
  useEffect(() => {
    chips.current.get(active ?? "")?.scrollIntoView({ inline: "center", block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [active]);
  const goTo = (id: string) => {
    setActive(id);
    sections.current.get(id)?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  };

  const tile = (p: MenuProduct, i: number) => (
    <li key={p.id}>
      <button onClick={() => setSheet({ product: p, tile: TILES[i % 2] })}
        className={`press flex h-full w-full flex-col rounded-[28px] p-3 text-left text-mist ${TILES[i % 2]}`}>
        <span className="display px-1 text-[22px]">{p.name}</span>
        <span className="mt-2 w-fit rounded-full bg-ink px-2.5 py-1 text-xs font-semibold">
          {p.sizes.length > 1 ? `${p.sizes.length} sizes` : p.sizes[0].name}
        </span>
        <DrinkImage src={p.imageUrl} name={p.name} category={catName(p.categoryId)} className="mx-auto my-3 aspect-square w-4/5" />
        <span className="mt-auto flex items-center justify-between rounded-full bg-ink/45 py-1 pl-4 pr-1 backdrop-blur">
          <Peso value={p.sizes[0].price} className="text-sm font-bold" />
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-mist text-ink"><BagIcon className="h-4 w-4" /></span>
        </span>
      </button>
    </li>
  );

  return (
    <div data-reveal={revealing || undefined}>
      <header className="rise mb-5 flex items-center gap-3" style={d(0)}>
        <span aria-hidden className="display flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blush text-3xl text-mist">7</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">{greeting}</p>
          <h1 className="truncate text-2xl">Seven Coffee &amp; Tea</h1>
        </div>
        <span title="Tue–Sat · 6:30 AM–7:00 PM" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-card">
          <BellIcon className="h-6 w-6" />
        </span>
      </header>

      <label className="rise mb-6 flex h-14 items-center gap-3 rounded-full bg-card pl-5 pr-1.5" style={d(40)}>
        <SearchIcon className="h-5 w-5 shrink-0 text-ink" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search coffee, milk tea…"
          aria-label="Search the menu" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink/80" />
        <span className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-mist ${open ? "bg-brand" : "bg-lime"}`}>
          <span className="h-2 w-2 rounded-full bg-mist" /> {open ? "Open now" : "Closed"}
        </span>
      </label>

      {q ? (
        <section>
          <h2 className="mb-3 text-2xl">Results for “{query.trim()}”</h2>
          {results.length === 0 ? <p className="card text-center text-muted">No drinks match your search.</p>
            : <ul className="grid grid-cols-2 gap-4">{results.map(tile)}</ul>}
        </section>
      ) : (
        <>
          <section className="rise mb-6" style={d(90)}>
            <h2 className="mb-3 text-2xl">Special Offers</h2>
            <div className="promo-in relative overflow-hidden rounded-[28px] bg-lime p-5 text-mist">
              <p className="display max-w-[75%] text-[28px]">
                {open ? "Order ahead, skip the line at the counter" : "We're closed — schedule your next coffee"}
              </p>
              <p className="mt-2 max-w-[70%] text-sm text-mist/80">
                Bulk orders of 10–30 cups: schedule 2 hours ahead with a 50% down payment.
              </p>
              <button type="button" onClick={() => menu.categories[0] && goTo(menu.categories[0].id)}
                className="press mt-4 inline-flex h-12 items-center rounded-full bg-ink px-6 font-medium text-mist">
                {open ? "Order now" : "Schedule"}
              </button>
              <span aria-hidden className="display pointer-events-none absolute -bottom-6 -right-2 text-[120px] leading-none text-gold/40">7</span>
            </div>
          </section>

          {/* Pinned category chips (scroll-spy) */}
          <div className="rise sticky top-0 z-20 -mx-4 mb-4 bg-mist/95 py-2 backdrop-blur" style={d(130)}>
            <div role="tablist" aria-label="Categories" className="flex gap-3 overflow-x-auto px-4 [scrollbar-width:none]">
              {menu.categories.map((c) => {
                const look = CATEGORY_LOOK[c.name] ?? CATEGORY_LOOK.Coffee;
                const Icon = look.icon;
                const on = c.id === active;
                return (
                  <button key={c.id} role="tab" aria-selected={on} onClick={() => goTo(c.id)}
                    ref={(el) => { if (el) chips.current.set(c.id, el); else chips.current.delete(c.id); }}
                    className={`press flex h-14 shrink-0 items-center gap-2.5 rounded-full pl-1.5 pr-4 text-sm font-medium ${on ? "bg-ink text-mist" : "bg-card text-ink"}`}>
                    <span className={`flex h-11 w-11 items-center justify-center rounded-full text-mist ${look.circle}`}><Icon className="h-5 w-5" /></span>
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Small ad banners between the categories and the drinks */}
          <div className="rise mb-6" style={d(160)}>
            <AdStrip menu={menu} open={open}
              onCategory={(name) => { const c = menu.categories.find((x) => x.name === name); if (c) goTo(c.id); }}
              onProduct={(p) => setSheet({ product: p, tile: "bg-olive" })} />
          </div>

          {menu.categories.map((c, ci) => (
            <section key={c.id} id={`cat-${c.id}`} aria-labelledby={`h-${c.id}`}
              ref={(el) => { if (el) sections.current.set(c.id, el); else sections.current.delete(c.id); }}
              className="rise mb-8 scroll-mt-24" style={d(190 + ci * 30)}>
              <h2 id={`h-${c.id}`} className="mb-3 text-2xl">{c.name}</h2>
              <ul className="grid grid-cols-2 gap-4">{c.products.map(tile)}</ul>
            </section>
          ))}
        </>
      )}

      <BasketBar />

      {welcome && (
        <Welcome featured={featured} categoryOf={(p) => catName(p.categoryId)} onStart={finishWelcome}
          onPick={(p) => { finishWelcome(); setSheet({ product: p, tile: "bg-lime" }); }} />
      )}

      {sheet && (
        <ProductSheet product={sheet.product} tile={sheet.tile} category={catName(sheet.product.categoryId)} addons={menu.addons}
          onClose={() => setSheet(null)} onAdd={add} />
      )}
    </div>
  );
}
