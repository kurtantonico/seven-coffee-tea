"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { ArrowLeftIcon, FilterIcon } from "@/components/icons";
import { ProductSheet } from "@/components/ProductSheet";
import { ProductTile, quickItem } from "@/components/ProductTile";
import { useCart } from "@/lib/cart";
import type { Menu, MenuProduct } from "@/lib/menu-types";
import { tileFor } from "@/lib/tiles";

type Sort = "menu" | "low" | "high";

/**
 * Explore, after the reference: a two-column staggered grid of pastel tiles, an item count
 * with a filter button (category + price sort in a sheet). Tiles rise in once, 45ms apart.
 */
export function ExploreClient({ menu, only, title = "Explore", empty }: {
  menu: Menu; only?: string[]; title?: string; empty?: React.ReactNode;
}) {
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("menu");
  const [filters, setFilters] = useState(false);
  const [sheet, setSheet] = useState<{ product: MenuProduct; tile: string } | null>(null);
  const { add } = useCart();
  const catName = (p: MenuProduct) => menu.categories.find((c) => c.id === p.categoryId)?.name;

  const items = useMemo(() => {
    let list = menu.categories.flatMap((c) => c.products);
    if (only) list = only.map((id) => list.find((p) => p.id === id)).filter((p): p is MenuProduct => !!p);
    if (cat !== "all") list = list.filter((p) => p.categoryId === cat);
    const price = (p: MenuProduct) => p.sizes[0].price;
    if (sort === "low") list = [...list].sort((a, b) => price(a) - price(b));
    if (sort === "high") list = [...list].sort((a, b) => price(b) - price(a));
    return list;
  }, [menu, only, cat, sort]);

  const tile = (p: MenuProduct, i: number, col: number) => (
    <ProductTile key={p.id} p={p} tile={tileFor(i)} category={catName(p)} tall={(i + col) % 2 === 0}
      className="tile-in" style={{ "--d": `${i * 45}ms` } as CSSProperties}
      onOpen={() => setSheet({ product: p, tile: tileFor(i) })} onQuickAdd={() => add(quickItem(p))} />
  );
  const left = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  return (
    <div>
      <div className="mb-6 flex items-center">
        <Link href="/" aria-label="Back" className="press flex h-14 w-14 items-center justify-center rounded-full border border-ink/10"><ArrowLeftIcon /></Link>
        <h1 className="flex-1 pr-14 text-center text-[28px]">{title}</h1>
      </div>

      {only && only.length === 0 ? empty : (
        <div key={`${cat}-${sort}`} className="flex gap-3">
          <div className="flex flex-1 flex-col gap-3">{left.map((p) => tile(p, items.indexOf(p), 0))}</div>
          <div className="flex flex-1 flex-col gap-3">
            <button type="button" onClick={() => setFilters(true)}
              className="press flex h-14 items-center justify-between rounded-full bg-card pl-5 pr-1.5 text-sm font-medium">
              {items.length} {items.length === 1 ? "item" : "items"}
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mist shadow-sm"><FilterIcon /></span>
            </button>
            {right.map((p) => tile(p, items.indexOf(p), 1))}
          </div>
        </div>
      )}
      {items.length === 0 && !(only && only.length === 0) && <p className="card mt-3 text-center text-sm text-muted">Nothing here yet. Try another category.</p>}

      {filters && (
        <BottomSheet title="Filter" onClose={() => setFilters(false)}
          footer={(close) => <button type="button" className="btn-primary w-full" onClick={close}>Show {items.length} {items.length === 1 ? "item" : "items"}</button>}>
          <div className="flex flex-col gap-5 px-5 pb-2">
            <div>
              <p className="mb-2 text-sm font-semibold">Category</p>
              <div className="flex flex-wrap gap-2">
                {[{ id: "all", name: "All" }, ...menu.categories].map((c) => (
                  <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}
                    className={`press h-11 rounded-full px-5 text-sm font-medium ${cat === c.id ? "bg-ink text-mist" : "bg-card"}`}>{c.name}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Sort by</p>
              <div className="flex flex-wrap gap-2">
                {([["menu", "Menu order"], ["low", "Price: low to high"], ["high", "Price: high to low"]] as const).map(([v, label]) => (
                  <button key={v} type="button" aria-pressed={sort === v} onClick={() => setSort(v)}
                    className={`press h-11 rounded-full px-5 text-sm font-medium ${sort === v ? "bg-ink text-mist" : "bg-card"}`}>{label}</button>
                ))}
              </div>
            </div>
          </div>
        </BottomSheet>
      )}
      {sheet && (
        <ProductSheet product={sheet.product} tile={sheet.tile} category={catName(sheet.product)} addons={menu.addons}
          onClose={() => setSheet(null)} onAdd={add} />
      )}
    </div>
  );
}
