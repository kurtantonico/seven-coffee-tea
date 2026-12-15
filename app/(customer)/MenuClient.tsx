"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AdStrip } from "@/components/AdStrip";
import { HeroCarousel } from "@/components/HeroCarousel";
import { BellIcon, ChevronRightIcon, SearchIcon } from "@/components/icons";
import { ProductSheet } from "@/components/ProductSheet";
import { ProductTile, quickItem } from "@/components/ProductTile";
import { Welcome, WELCOMED_KEY } from "@/components/Welcome";
import { useCart } from "@/lib/cart";
import type { Menu, MenuProduct } from "@/lib/menu-types";
import { tileFor } from "@/lib/tiles";

function readWelcomed(): boolean {
  try { return !!localStorage.getItem(WELCOMED_KEY); } catch { return true; }
}

/** Home, after the reference: greeting, search, category pills, a cover-flow of drinks, small promos. */
export function MenuClient({ menu, open, greeting, name, initial }: {
  menu: Menu; open: boolean; greeting: string; name: string | null; initial: string;
}) {
  const [cat, setCat] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<{ product: MenuProduct; tile: string } | null>(null);
  const { add } = useCart();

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

  const all = useMemo(() => menu.categories.flatMap((c) => c.products), [menu]);
  const catName = (p: MenuProduct) => menu.categories.find((c) => c.id === p.categoryId)?.name;
  const shown = cat === "all" ? all : menu.categories.find((c) => c.id === cat)?.products ?? [];
  const q = query.trim().toLowerCase();
  const results = q ? all.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q)) : [];
  const featured = useMemo(() => menu.categories.map((c) => c.products[0]).filter(Boolean), [menu]);

  return (
    <div data-reveal={revealing || undefined}>
      <header className="rise mb-6 flex items-center gap-3" style={d(0)}>
        <div className="min-w-0 flex-1">
          <p className="text-[26px] leading-tight">{greeting},</p>
          <h1 className="truncate text-[28px]">{name ?? "Coffee lover"}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <span className={`h-2 w-2 rounded-full ${open ? "bg-leaf" : "bg-lime"}`} />
            {open ? "Open now · until 7:00 PM" : "Closed · Tue–Sat, 6:30 AM–7:00 PM"}
          </p>
        </div>
        <span title="Tue–Sat · 6:30 AM–7:00 PM" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-ink/10">
          <BellIcon className="h-6 w-6" />
        </span>
        <Link href="/account" aria-label="Profile" className="press flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-peach text-xl font-bold">
          {initial}
        </Link>
      </header>

      <label className="rise mb-5 flex h-14 items-center gap-3 rounded-full bg-card px-5" style={d(40)}>
        <SearchIcon className="h-5 w-5 shrink-0 text-muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…" aria-label="Search the menu"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
      </label>

      {q ? (
        <section className="swap-in">
          <h2 className="mb-3 text-xl">Results for “{query.trim()}”</h2>
          {results.length === 0 ? <p className="card text-center text-sm text-muted">No drinks match your search.</p> : (
            <div className="grid grid-cols-2 gap-3">
              {results.map((p, i) => (
                <ProductTile key={p.id} p={p} tile={tileFor(i)} category={catName(p)}
                  onOpen={() => setSheet({ product: p, tile: tileFor(i) })} onQuickAdd={() => add(quickItem(p))} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <div role="tablist" aria-label="Categories" className="rise -mx-4 mb-5 flex gap-2.5 overflow-x-auto px-4 [scrollbar-width:none]" style={d(80)}>
            {[{ id: "all", name: "All" }, ...menu.categories].map((c) => (
              <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
                className={`press h-12 shrink-0 rounded-full px-6 text-sm font-medium ${cat === c.id ? "bg-ink text-mist" : "bg-card text-ink"}`}>
                {c.name}
              </button>
            ))}
          </div>

          <div key={cat} className="rise swap-in mb-6" style={d(120)}>
            <HeroCarousel products={shown} tileFor={tileFor} categoryOf={catName}
              onOpen={(p, tile) => setSheet({ product: p, tile })} onQuickAdd={(p) => add(quickItem(p))} />
          </div>

          <div className="rise mb-6" style={d(160)}>
            <AdStrip menu={menu} open={open}
              onCategory={(n) => { const c = menu.categories.find((x) => x.name === n); if (c) setCat(c.id); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}
              onProduct={(p) => setSheet({ product: p, tile: "bg-olive" })} />
          </div>

          <Link href="/explore" className="rise press mb-4 flex items-center justify-between rounded-[28px] bg-card p-5" style={d(200)}>
            <span>
              <span className="block text-lg font-bold">Explore the full menu</span>
              <span className="block text-sm text-muted">{all.length} drinks · coffee, milk tea, refreshers, frappe</span>
            </span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-mist"><ChevronRightIcon /></span>
          </Link>
        </>
      )}

      {welcome && (
        <Welcome featured={featured} categoryOf={catName} onStart={finishWelcome}
          onPick={(p) => { finishWelcome(); setSheet({ product: p, tile: "bg-peach" }); }} />
      )}
      {sheet && (
        <ProductSheet product={sheet.product} tile={sheet.tile} category={catName(sheet.product)} addons={menu.addons}
          onClose={() => setSheet(null)} onAdd={add} />
      )}
    </div>
  );
}
