"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { DrinkImage } from "@/components/DrinkImage";
import { BagIcon, BellIcon, FrappeIcon, HotCupIcon, IcedCupIcon, SearchIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { ProductSheet } from "@/components/ProductSheet";
import { Welcome, WELCOMED_KEY } from "@/components/Welcome";
import { useCart } from "@/lib/cart";
import type { Menu, MenuProduct } from "@/lib/menu-types";

/** Tile colours alternate like the reference's "Recommended for you" cards. */
function readWelcomed(): boolean {
  try { return !!localStorage.getItem(WELCOMED_KEY); } catch { return true; }
}

export const TILES = ["bg-blush", "bg-olive", "bg-lime"] as const;

const CATEGORY_LOOK: Record<string, { icon: typeof HotCupIcon; circle: string }> = {
  Coffee: { icon: HotCupIcon, circle: "bg-brand" },
  "Milk tea": { icon: IcedCupIcon, circle: "bg-sky" },
  Frappe: { icon: FrappeIcon, circle: "bg-lime" },
};

export function MenuClient({ menu, open, greeting }: { menu: Menu; open: boolean; greeting: string }) {
  const [tab, setTab] = useState(menu.categories[0]?.id);
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<{ product: MenuProduct; tile: string } | null>(null);
  const [toast, setToast] = useState<{ text: string; closing: boolean } | null>(null);
  const toastTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const showToast = (text: string) => {
    toastTimers.current.forEach(clearTimeout);
    setToast({ text, closing: false });
    toastTimers.current = [
      setTimeout(() => setToast((t) => (t ? { ...t, closing: true } : t)), 1800),
      setTimeout(() => setToast(null), 2000),
    ];
  };
  const { add } = useCart();
  // Shown once per device. The server render treats everyone as welcomed, so it never flashes.
  const seen = useSyncExternalStore(() => () => {}, readWelcomed, () => true);
  const [dismissed, setDismissed] = useState(false);
  const welcome = !seen && !dismissed;
  // The menu rises in once, only as the welcome screen fades away (row 6).
  const [revealing, setRevealing] = useState(false);
  const finishWelcome = () => {
    try { localStorage.setItem(WELCOMED_KEY, "1"); } catch { /* ignore */ }
    setRevealing(true);               // menu starts rising under the fading welcome…
    setTimeout(() => setDismissed(true), 350); // …which unmounts once its 350ms fade is done
  };
  const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
  const featured = useMemo(() => menu.categories.map((c) => c.products[0]).filter(Boolean), [menu]);

  const category = menu.categories.find((c) => c.id === tab) ?? menu.categories[0];
  const catName = (id: string) => menu.categories.find((c) => c.id === id)?.name;
  const q = query.trim().toLowerCase();
  const products = useMemo(
    () => q ? menu.categories.flatMap((c) => c.products).filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q))
            : category?.products ?? [],
    [q, menu, category],
  );

  return (
    <div data-reveal={revealing || undefined}>
      {/* Greeting header */}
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

      {/* Search with green pill */}
      <label className="rise mb-6 flex h-14 items-center gap-3 rounded-full bg-card pl-5 pr-1.5" style={d(40)}>
        <SearchIcon className="h-5 w-5 shrink-0 text-ink" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search coffee, milk tea…"
          aria-label="Search the menu" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink/80" />
        <span className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-mist ${open ? "bg-brand" : "bg-lime"}`}>
          <span className="h-2 w-2 rounded-full bg-mist" /> {open ? "Open now" : "Closed"}
        </span>
      </label>

      {/* Promo card */}
      {!q && (
        <section className="rise mb-6" style={d(90)}>
          <h2 className="mb-3 text-2xl">Special Offers</h2>
          <div className="relative overflow-hidden rounded-[28px] bg-lime p-5 text-mist">
            <p className="display max-w-[75%] text-[28px]">
              {open ? "Order ahead, skip the line at the counter" : "We're closed — schedule your next coffee"}
            </p>
            <p className="mt-2 max-w-[70%] text-sm text-mist/80">
              Bulk orders of 10–30 cups: schedule 2 hours ahead with a 50% down payment.
            </p>
            <a href="#menu" className="mt-4 inline-flex h-12 items-center rounded-full bg-ink px-6 font-medium text-mist">
              {open ? "Order now" : "Schedule"}
            </a>
            <span aria-hidden className="display pointer-events-none absolute -bottom-6 -right-2 text-[120px] leading-none text-gold/40">7</span>
          </div>
        </section>
      )}

      {/* Category chips with icon circles */}
      {!q && (
        <div role="tablist" aria-label="Categories" id="menu" style={d(130)} className="rise -mx-4 mb-6 flex scroll-mt-4 gap-3 overflow-x-auto px-4 pb-1">
          {menu.categories.map((c) => {
            const look = CATEGORY_LOOK[c.name] ?? CATEGORY_LOOK.Coffee;
            const Icon = look.icon;
            const on = c.id === category?.id;
            return (
              <button key={c.id} role="tab" aria-selected={on} onClick={() => setTab(c.id)}
                className={`press flex h-16 shrink-0 items-center gap-3 rounded-full pl-2 pr-5 font-medium ${on ? "bg-ink text-mist" : "bg-card text-ink"}`}>
                <span className={`flex h-12 w-12 items-center justify-center rounded-full text-mist ${look.circle}`}><Icon className="h-6 w-6" /></span>
                {c.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="rise mb-3 flex items-baseline justify-between" style={d(160)}>
        <h2 className="text-2xl">{q ? `Results for “${query.trim()}”` : category ? category.name : "Menu"}</h2>
        <span className="text-sm text-muted">{products.length} drinks</span>
      </div>

      {products.length === 0 && <p className="card text-center text-muted">No drinks match your search.</p>}

      {/* Product tiles */}
      <ul className="rise grid grid-cols-2 gap-4" style={d(190)}>
        {products.map((p, i) => {
          const tile = TILES[i % 2];
          return (
            <li key={p.id}>
              <button onClick={() => setSheet({ product: p, tile })}
                className={`press flex h-full w-full flex-col rounded-[28px] p-3 text-left text-mist ${tile}`}>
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
        })}
      </ul>

      {welcome && (
        <Welcome featured={featured} categoryOf={(p) => catName(p.categoryId)} onStart={finishWelcome}
          onPick={(p) => { finishWelcome(); setSheet({ product: p, tile: "bg-lime" }); }} />
      )}

      {sheet && (
        <ProductSheet product={sheet.product} tile={sheet.tile} category={catName(sheet.product.categoryId)} addons={menu.addons}
          onClose={() => setSheet(null)}
          onAdd={(item) => { add(item); showToast(`Added ${item.qty} × ${item.name}`); }} />
      )}

      {toast && (
        <div role="status" data-closing={toast.closing || undefined}
          className="toast fixed inset-x-0 top-5 z-[70] mx-auto w-fit rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-mist shadow-xl">{toast.text}</div>
      )}
    </div>
  );
}
