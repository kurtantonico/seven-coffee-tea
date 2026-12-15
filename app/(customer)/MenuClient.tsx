"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AdStrip } from "@/components/AdStrip";
import { HeroCarousel } from "@/components/HeroCarousel";
import { BellIcon, SearchIcon } from "@/components/icons";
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
  const [active, setActive] = useState(menu.categories[0]?.id);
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
  const q = query.trim().toLowerCase();
  const results = q ? all.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(q)) : [];
  const featured = useMemo(() => menu.categories.map((c) => c.products[0]).filter(Boolean), [menu]);
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sticky category chips follow the scroll (scroll-spy) and glide to a section on tap.
  const sections = useRef(new Map<string, HTMLElement>());
  const chips = useRef(new Map<string, HTMLElement>());
  useEffect(() => {
    if (q) return;
    const io = new IntersectionObserver((entries) => {
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id.replace("cat-", ""));
    }, { rootMargin: "-90px 0px -60% 0px" });
    sections.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [q, menu]);
  useEffect(() => {
    chips.current.get(active ?? "")?.scrollIntoView({ inline: "center", block: "nearest", behavior: reduce() ? "auto" : "smooth" });
  }, [active]);
  const goTo = (id: string) => {
    setActive(id);
    sections.current.get(id)?.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" });
  };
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
          <div className="rise mb-6" style={d(80)}>
            <HeroCarousel products={all} tileFor={tileFor} categoryOf={catName}
              onOpen={(p, tile) => setSheet({ product: p, tile })} onQuickAdd={(p) => add(quickItem(p))} />
          </div>

          <div className="rise mb-6" style={d(120)}>
            <AdStrip menu={menu} open={open}
              onCategory={(n) => { const c = menu.categories.find((x) => x.name === n); if (c) goTo(c.id); }}
              onProduct={(p) => setSheet({ product: p, tile: "bg-lavender" })} />
          </div>

          {/* Sticky category chips (scroll-spy) over the full menu */}
          <div className="rise sticky top-0 z-20 -mx-4 mb-4 bg-mist/90 py-2.5 backdrop-blur-md" style={d(160)}>
            <div role="tablist" aria-label="Categories" className="flex gap-2.5 overflow-x-auto px-4 [scrollbar-width:none]">
              {menu.categories.map((c) => (
                <button key={c.id} role="tab" aria-selected={active === c.id} onClick={() => goTo(c.id)}
                  ref={(el) => { if (el) chips.current.set(c.id, el); else chips.current.delete(c.id); }}
                  className={`press chip h-11 shrink-0 rounded-full px-5 text-sm font-medium ${active === c.id ? "bg-ink text-mist" : "bg-card text-ink"}`}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {menu.categories.map((c, ci) => (
            <section key={c.id} id={`cat-${c.id}`} aria-labelledby={`h-${c.id}`}
              ref={(el) => { if (el) sections.current.set(c.id, el); else sections.current.delete(c.id); }}
              className="rise mb-8 scroll-mt-20" style={d(200 + ci * 30)}>
              <h2 id={`h-${c.id}`} className="mb-3 text-xl">{c.name}</h2>
              <div className="grid grid-cols-2 gap-3">
                {c.products.map((p) => {
                  const tile = tileFor(all.indexOf(p));
                  return <ProductTile key={p.id} p={p} tile={tile} category={c.name}
                    onOpen={() => setSheet({ product: p, tile })} onQuickAdd={() => add(quickItem(p))} />;
                })}
              </div>
            </section>
          ))}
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
