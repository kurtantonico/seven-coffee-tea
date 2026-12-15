"use client";

import { useState } from "react";
import type { MenuAddon, MenuProduct } from "@/lib/menu-types";
import type { CartItem } from "@/lib/cart";
import { Peso } from "./Peso";

/** Bottom sheet to choose size, add-ons and quantity. Defaults are preselected, so "Add" is one tap. */
export function ProductSheet({ product, addons, onAdd, onClose }: {
  product: MenuProduct; addons: MenuAddon[]; onAdd: (item: CartItem) => void; onClose: () => void;
}) {
  const [sizeId, setSizeId] = useState((product.sizes.find((s) => s.isDefault) ?? product.sizes[0]).id);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const size = product.sizes.find((s) => s.id === sizeId)!;
  const chosen = addons.filter((a) => addonIds.includes(a.id));
  const unitPrice = size.price + chosen.reduce((s, a) => s + a.price, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div role="dialog" aria-label={product.name} onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-card p-5 sm:rounded-3xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-3xl uppercase">{product.name}</h2>
            <p className="text-sm text-muted">{product.description}</p>
          </div>
          <button onClick={onClose} className="btn-ghost min-h-10 px-3" aria-label="Close">✕</button>
        </div>

        {product.sizes.length > 1 && (
          <fieldset className="mb-4">
            <legend className="label">Size</legend>
            <div className="grid grid-cols-2 gap-2">
              {product.sizes.map((s) => (
                <button key={s.id} type="button" onClick={() => setSizeId(s.id)} aria-pressed={s.id === sizeId}
                  className={`btn flex-col gap-0 border ${s.id === sizeId ? "border-brand bg-brand/20" : "border-ink/15 bg-surface"}`}>
                  <span>{s.name}</span><Peso value={s.price} className="text-sm font-normal" />
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {addons.length > 0 && (
          <fieldset className="mb-4">
            <legend className="label">Add-ons</legend>
            <div className="grid grid-cols-2 gap-2">
              {addons.map((a) => {
                const on = addonIds.includes(a.id);
                return (
                  <button key={a.id} type="button" aria-pressed={on}
                    onClick={() => setAddonIds(on ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id])}
                    className={`btn justify-between border text-sm ${on ? "border-brand bg-brand/20" : "border-ink/15 bg-surface"}`}>
                    <span>{a.name}</span><span className="font-normal">+<Peso value={a.price} /></span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mb-5 flex items-center justify-between">
          <span className="label mb-0">Quantity</span>
          <div className="flex items-center gap-3">
            <button type="button" className="btn-ghost w-12" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="One less">−</button>
            <span className="w-8 text-center text-xl font-bold tabular-nums" aria-live="polite">{qty}</span>
            <button type="button" className="btn-ghost w-12" onClick={() => setQty(Math.min(30, qty + 1))} aria-label="One more">+</button>
          </div>
        </div>

        <button className="btn-primary w-full justify-between" onClick={() => onAdd({
          productId: product.id, sizeId, addonIds, qty,
          name: product.name, sizeName: size.name, unitPrice, addonNames: chosen.map((a) => a.name),
        })}>
          <span>Add</span><Peso value={unitPrice * qty} />
        </button>
      </div>
    </div>
  );
}
