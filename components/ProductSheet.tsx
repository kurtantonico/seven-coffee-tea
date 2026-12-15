"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CartItem } from "@/lib/cart";
import type { MenuAddon, MenuProduct } from "@/lib/menu-types";
import { DrinkImage } from "./DrinkImage";
import { ArrowLeftIcon, MinusIcon, PlusIcon, SparkleIcon } from "./icons";
import { Peso } from "./Peso";

/**
 * Full-screen product detail after the reference: a coloured top half with the drink's
 * name repeated huge and faded behind the cup, then a dark panel with size pills, add-ons,
 * quantity and a white "Add to Basket". The default size is preselected, so it is one tap.
 */
export function ProductSheet({ product, addons, tile = "bg-brand", category, onAdd, onClose }: {
  product: MenuProduct; addons: MenuAddon[]; tile?: string; category?: string;
  onAdd: (item: CartItem) => void; onClose: () => void;
}) {
  const [sizeId, setSizeId] = useState((product.sizes.find((s) => s.isDefault) ?? product.sizes[0]).id);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const size = product.sizes.find((s) => s.id === sizeId)!;
  const chosen = addons.filter((a) => addonIds.includes(a.id));
  const unitPrice = size.price + chosen.reduce((s, a) => s + a.price, 0);
  const word = product.name.split(" ")[0];

  // Exit: play the slide-down, then unmount. The timer is a fallback for reduced motion,
  // where there is no transform transition to end.
  const [closing, setClosing] = useState(false);
  const done = useRef(false);
  const finish = useCallback(() => { if (!done.current) { done.current = true; onClose(); } }, [onClose]);
  const requestClose = useCallback(() => {
    setClosing(true);
    setTimeout(finish, 300);
  }, [finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") requestClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [requestClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={product.name} data-closing={closing || undefined}
      onClick={(e) => { if (e.target === e.currentTarget) requestClose(); }}
      className="sheet-backdrop fixed inset-0 z-50 flex justify-center bg-black/60">
      <div className="sheet-panel flex h-full w-full max-w-md flex-col overflow-y-auto bg-mist"
        onTransitionEnd={(e) => { if (closing && e.target === e.currentTarget && e.propertyName === "transform") finish(); }}>
        {/* Coloured hero */}
        <div className={`relative shrink-0 overflow-hidden ${tile}`}>
          <div aria-hidden className="display pointer-events-none absolute inset-0 select-none overflow-hidden text-[150px] leading-[0.85] text-mist/10">
            <div className="-ml-4">{word}</div><div className="-ml-10">{word}</div>
          </div>
          <button onClick={requestClose} aria-label="Back to menu"
            className="press absolute left-4 top-4 z-10 flex h-14 w-14 items-center justify-center rounded-full bg-mist text-ink">
            <ArrowLeftIcon className="h-6 w-6" />
          </button>
          <DrinkImage src={product.imageUrl} name={product.name} category={category} className="relative mx-auto h-72 w-auto pt-10 pb-4" />
        </div>

        {/* Dark panel */}
        <div className="flex flex-1 flex-col gap-5 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-mist"><SparkleIcon /></span>
                {category ? `Seven's ${category.toLowerCase()}` : "Seven's pick"}
              </p>
              <h2 className="text-[40px]">{product.name}</h2>
            </div>
            <div className="text-right">
              <Peso value={unitPrice * qty} className="display text-3xl text-brand" />
              {qty > 1 && <p className="text-sm text-muted"><Peso value={unitPrice} /> each</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl bg-card p-4">
              <p className="text-xl font-semibold">{size.name}</p>
              <p className="text-sm text-muted">{product.sizes.length > 1 ? `${product.sizes.length} sizes available` : "One size"}</p>
            </div>
            <div className="rounded-3xl bg-card p-4">
              <p className="text-xl font-semibold">{chosen.length ? `+${chosen.length} add-on${chosen.length > 1 ? "s" : ""}` : "Classic"}</p>
              <p className="truncate text-sm text-muted">{chosen.length ? chosen.map((a) => a.name).join(" · ") : "No add-ons"}</p>
            </div>
          </div>

          {product.sizes.length > 1 && (
            <fieldset>
              <legend className="sr-only">Size</legend>
              <div className="flex gap-2">
                {product.sizes.map((s) => (
                  <button key={s.id} type="button" onClick={() => setSizeId(s.id)} aria-pressed={s.id === sizeId}
                    className={`h-14 flex-1 rounded-full text-base font-semibold press ${s.id === sizeId ? "bg-brand text-mist" : "bg-card text-ink"}`}>
                    {s.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {addons.length > 0 && (
            <fieldset>
              <legend className="label">Add-ons</legend>
              <div className="flex flex-wrap gap-2">
                {addons.map((a) => {
                  const on = addonIds.includes(a.id);
                  return (
                    <button key={a.id} type="button" aria-pressed={on}
                      onClick={() => setAddonIds(on ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id])}
                      className={`h-11 rounded-full px-4 text-sm font-medium press ${on ? "bg-brand text-mist" : "bg-card text-ink"}`}>
                      {a.name} <span className={on ? "text-mist/70" : "text-muted"}>+<Peso value={a.price} /></span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <p className="text-[15px] leading-relaxed text-ink/90">{product.description}</p>

          <div className="mt-auto flex items-center gap-3">
            <div className="flex h-14 items-center gap-1 rounded-full bg-card px-1">
              <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="One less"
                className="press flex h-12 w-12 items-center justify-center rounded-full"><MinusIcon /></button>
              <span className="w-6 text-center text-lg font-bold tabular-nums" aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty(Math.min(30, qty + 1))} aria-label="One more"
                className="press flex h-12 w-12 items-center justify-center rounded-full"><PlusIcon /></button>
            </div>
            <button className="btn-primary flex-1" disabled={closing} onClick={() => {
              onAdd({
                productId: product.id, sizeId, addonIds, qty,
                name: product.name, sizeName: size.name, unitPrice, addonNames: chosen.map((a) => a.name),
              });
              requestClose();
            }}>
              Add to Basket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
