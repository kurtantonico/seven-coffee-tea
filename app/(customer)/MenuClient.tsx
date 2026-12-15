"use client";

import Link from "next/link";
import { useState } from "react";
import { DrinkImage } from "@/components/DrinkImage";
import { Peso } from "@/components/Peso";
import { ProductSheet } from "@/components/ProductSheet";
import { cartTotals, useCart } from "@/lib/cart";
import type { Menu, MenuProduct } from "@/lib/menu-types";

const TILES = ["bg-blush", "bg-olive", "bg-lime"];

export function MenuClient({ menu }: { menu: Menu }) {
  const [tab, setTab] = useState(menu.categories[0]?.id);
  const [open, setOpen] = useState<MenuProduct | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { lines, add } = useCart();
  const { cups, subtotal } = cartTotals(lines);
  const category = menu.categories.find((c) => c.id === tab) ?? menu.categories[0];
  const catName = (id: string) => menu.categories.find((c) => c.id === id)?.name;

  if (!category) return <p className="card">The menu is being updated. Please check back soon.</p>;

  return (
    <>
      <div role="tablist" aria-label="Categories" className="sticky top-[68px] z-20 -mx-4 mb-4 flex gap-2 overflow-x-auto bg-mist px-4 py-2">
        {menu.categories.map((c) => (
          <button key={c.id} role="tab" aria-selected={c.id === category.id} onClick={() => setTab(c.id)}
            className={`btn min-h-11 whitespace-nowrap rounded-full ${c.id === category.id ? "bg-ink text-mist" : "bg-card text-ink ring-1 ring-ink/10"}`}>
            {c.name}
          </button>
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {category.products.map((p, i) => (
          <li key={p.id}>
            <button onClick={() => setOpen(p)}
              className={`relative flex h-full w-full flex-col overflow-hidden rounded-[28px] p-3 text-left text-mist transition active:scale-[0.98] ${TILES[i % TILES.length]}`}>
              <span className="display text-xl uppercase leading-tight">{p.name}</span>
              <DrinkImage src={p.imageUrl} name={p.name} category={catName(p.categoryId)} className="my-2 aspect-square w-full rounded-2xl bg-none mix-blend-multiply" />
              <span className="mt-auto flex items-center justify-between rounded-full bg-mist/10 py-1 pl-3 pr-1 backdrop-blur">
                <Peso value={p.sizes[0].price} className="text-sm font-bold" />
                <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-mist text-lg text-ink">+</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <ProductSheet product={open} addons={menu.addons} onClose={() => setOpen(null)}
          onAdd={(item) => { add(item); setOpen(null); setToast(`Added ${item.qty} × ${item.name}`); setTimeout(() => setToast(null), 2000); }} />
      )}

      {toast && <div role="status" className="fixed inset-x-0 top-20 z-40 mx-auto w-fit rounded-full bg-brand px-4 py-2 text-sm font-semibold text-mist shadow">{toast}</div>}

      {cups > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-mist via-mist to-transparent p-4">
          <Link href="/cart" className="btn-primary mx-auto flex max-w-3xl justify-between">
            <span>View cart · {cups} {cups === 1 ? "cup" : "cups"}</span><Peso value={subtotal} />
          </Link>
        </div>
      )}
    </>
  );
}
