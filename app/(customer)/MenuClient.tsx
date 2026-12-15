"use client";

import Link from "next/link";
import { useState } from "react";
import { DrinkImage } from "@/components/DrinkImage";
import { Peso } from "@/components/Peso";
import { ProductSheet } from "@/components/ProductSheet";
import { cartTotals, useCart } from "@/lib/cart";
import type { Menu, MenuProduct } from "@/lib/menu-types";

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
      <div role="tablist" aria-label="Categories" className="sticky top-[68px] z-20 -mx-4 mb-4 flex gap-2 overflow-x-auto bg-cream px-4 py-2">
        {menu.categories.map((c) => (
          <button key={c.id} role="tab" aria-selected={c.id === category.id} onClick={() => setTab(c.id)}
            className={`btn min-h-11 whitespace-nowrap rounded-full ${c.id === category.id ? "bg-espresso text-foam" : "bg-foam ring-1 ring-espresso/15"}`}>
            {c.name}
          </button>
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {category.products.map((p) => (
          <li key={p.id}>
            <button onClick={() => setOpen(p)} className="card flex h-full w-full flex-col overflow-hidden p-0 text-left transition active:scale-[0.98]">
              <DrinkImage src={p.imageUrl} name={p.name} category={catName(p.categoryId)} className="aspect-square w-full" />
              <span className="flex flex-1 flex-col gap-1 p-3">
                <span className="font-semibold leading-tight">{p.name}</span>
                <span className="text-sm text-roast">from <Peso value={p.sizes[0].price} /></span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <ProductSheet product={open} addons={menu.addons} onClose={() => setOpen(null)}
          onAdd={(item) => { add(item); setOpen(null); setToast(`Added ${item.qty} × ${item.name}`); setTimeout(() => setToast(null), 2000); }} />
      )}

      {toast && <div role="status" className="fixed inset-x-0 top-20 z-40 mx-auto w-fit rounded-full bg-leaf px-4 py-2 text-sm font-semibold text-white shadow">{toast}</div>}

      {cups > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-cream via-cream to-transparent p-4">
          <Link href="/cart" className="btn-primary mx-auto flex max-w-3xl justify-between">
            <span>View cart · {cups} {cups === 1 ? "cup" : "cups"}</span><Peso value={subtotal} />
          </Link>
        </div>
      )}
    </>
  );
}
