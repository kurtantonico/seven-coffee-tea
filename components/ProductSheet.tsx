"use client";

import { useCallback, useRef, useState } from "react";
import type { CartItem } from "@/lib/cart";
import type { MenuAddon, MenuProduct } from "@/lib/menu-types";
import { BottomSheet } from "./BottomSheet";
import { sizeScale } from "@/lib/drink-stage";
import { haptic } from "@/lib/haptics";
import { DrinkStage, FlyingAddon, squash, type Flight, type StackItem } from "./DrinkStage";
import { CheckIcon, CloseIcon, MinusIcon, PlusIcon } from "./icons";
import { Peso } from "./Peso";

/**
 * Drink options as a bottom sheet, food-delivery style: photo, name with the price on the
 * same line, a short description, then "Size · Pick 1" radio rows and "Add-ons · Optional"
 * checkbox rows, with a sticky quantity + "Add to basket" bar. Default size is preselected.
 * The cup reacts: it springs to the picked size, and a ticked add-on flies from its row into
 * the cup, which bounces as it lands, then stays in a small stack on the photo.
 */
export function ProductSheet({ product, addons, tile = "bg-brand", category, onAdd, onClose }: {
  product: MenuProduct; addons: MenuAddon[]; tile?: string; category?: string;
  onAdd: (item: CartItem) => void; onClose: () => void;
}) {
  const offered = addons.filter((a) => product.addonIds.includes(a.id));
  const [sizeId, setSizeId] = useState((product.sizes.find((s) => s.isDefault) ?? product.sizes[0]).id);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const size = product.sizes.find((s) => s.id === sizeId)!;
  const chosen = offered.filter((a) => addonIds.includes(a.id));
  const unitPrice = size.price + chosen.reduce((s, a) => s + a.price, 0);

  const cupRef = useRef<HTMLDivElement>(null);
  const squashRef = useRef<HTMLDivElement>(null);
  const [stack, setStack] = useState<StackItem[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const nextKey = useRef(0);
  const sizeIndex = product.sizes.findIndex((s) => s.id === sizeId);

  const pickSize = (id: string) => {
    if (id === sizeId) return;
    setSizeId(id);
    squash(squashRef.current, "soft");
  };

  // Flights live in a ref too, so landing reads them without side effects inside a state update.
  const flightsRef = useRef<Flight[]>([]);
  const setFlightList = (f: Flight[]) => { flightsRef.current = f; setFlights(f); };
  const landed = useCallback((key: number) => {
    const fl = flightsRef.current.find((x) => x.key === key);
    flightsRef.current = flightsRef.current.filter((x) => x.key !== key);
    setFlights(flightsRef.current);
    if (!fl) return;
    setStack((st) => (st.some((x) => x.addon.id === fl.addon.id && !x.leaving) ? st
      : [...st.filter((x) => x.addon.id !== fl.addon.id), { addon: fl.addon }]));
    squash(squashRef.current, "land");
    haptic("tick");
  }, []);

  const toggleAddon = (a: MenuAddon, from: Element | null) => {
    const on = addonIds.includes(a.id);
    if (on) {
      setAddonIds(addonIds.filter((x) => x !== a.id));
      setFlightList(flightsRef.current.filter((x) => x.addon.id !== a.id));
      setStack((st) => st.map((x) => (x.addon.id === a.id ? { ...x, leaving: true } : x)));
      setTimeout(() => setStack((st) => st.filter((x) => !(x.addon.id === a.id && x.leaving))), 170);
      squash(squashRef.current, "soft");
      return;
    }
    setAddonIds([...addonIds, a.id]);
    const r = from?.getBoundingClientRect();
    if (!r || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStack((st) => [...st.filter((x) => x.addon.id !== a.id), { addon: a }]);
      return;
    }
    setFlightList([...flightsRef.current, { key: nextKey.current++, addon: a, x: r.left + r.width / 2, y: r.top + r.height / 2 }]);
  };

  return (
    <BottomSheet label={product.name} onClose={onClose}
      footer={(close) => (
        <div className="flex items-center gap-3">
          <div className="flex h-12 items-center rounded-full bg-card px-1">
            <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="One less" disabled={qty === 1}
              className="press flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-30"><MinusIcon className="h-4 w-4" /></button>
            <span className="w-7 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty(Math.min(30, qty + 1))} aria-label="One more"
              className="press flex h-10 w-10 items-center justify-center rounded-full"><PlusIcon className="h-4 w-4" /></button>
          </div>
          <button className="btn-primary min-h-12 flex-1 justify-between px-5 text-base" onClick={() => {
            onAdd({
              productId: product.id, sizeId, addonIds, qty,
              name: product.name, sizeName: size.name, unitPrice, addonNames: chosen.map((a) => a.name),
            });
            close();
          }}>
            <span>Add to basket</span><Peso value={unitPrice * qty} />
          </button>
        </div>
      )}>
      {(close) => (
        <>
          <DrinkStage src={product.imageUrl} name={product.name} category={category} tile={tile}
            scale={sizeScale(Math.max(0, sizeIndex), product.sizes.length)} stack={stack} cupRef={cupRef} squashRef={squashRef}>
            <button type="button" onClick={close} aria-label="Close"
              className="press absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-mist/90 text-ink">
              <CloseIcon />
            </button>
          </DrinkStage>
          {flights.map((f) => <FlyingAddon key={f.key} flight={f} cupRef={cupRef} onLand={landed} />)}

          <div className="px-5 pb-2 pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-sans text-lg font-semibold leading-snug tracking-normal">{product.name}</h2>
              <Peso value={size.price} className="shrink-0 text-lg font-semibold" />
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-muted">{product.description}</p>
          </div>

          {product.sizes.length > 1 && (
            <Section title="Size" hint="Pick 1" required>
              {product.sizes.map((s) => (
                <OptionRow key={s.id} type="radio" checked={s.id === sizeId} onSelect={() => pickSize(s.id)} label={s.name}
                  price={<Peso value={s.price} />} />
              ))}
            </Section>
          )}

          {offered.length > 0 && (
            <Section title="Add-ons" hint="Optional">
              {offered.map((a) => {
                const on = addonIds.includes(a.id);
                return (
                  <OptionRow key={a.id} type="checkbox" checked={on} label={a.name} price={<>+<Peso value={a.price} /></>}
                    onSelect={(row) => toggleAddon(a, row.querySelector(".option-mark"))} />
                );
              })}
            </Section>
          )}
          <div className="h-2" />
        </>
      )}
    </BottomSheet>
  );
}

function Section({ title, hint, required, children }: { title: string; hint: string; required?: boolean; children: React.ReactNode }) {
  return (
    <fieldset className="mt-2 border-t-8 border-card px-5 pt-4">
      <legend className="sr-only">{title}</legend>
      <div className="mb-1 flex items-center justify-between">
        <p className="font-semibold">{title}</p>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${required ? "bg-lime text-mist" : "bg-card text-muted"}`}>
          {required ? `Required · ${hint}` : hint}
        </span>
      </div>
      <div className="divide-y divide-ink/5">{children}</div>
    </fieldset>
  );
}

function OptionRow({ type, checked, onSelect, label, price }: {
  type: "radio" | "checkbox"; checked: boolean; onSelect: (row: HTMLElement) => void; label: string; price: React.ReactNode;
}) {
  return (
    <button type="button" role={type} aria-checked={checked} onClick={(e) => onSelect(e.currentTarget)}
      className="flex w-full items-center gap-3 py-3 text-left text-sm active:bg-ink/5">
      <span className={`option-mark flex h-5 w-5 shrink-0 items-center justify-center border-2 ${type === "radio" ? "rounded-full" : "rounded-md"} ${checked ? "border-brand bg-brand text-mist" : "border-ink/30"}`}>
        {checked && (type === "radio" ? <span className="h-2 w-2 rounded-full bg-mist" /> : <CheckIcon className="h-3.5 w-3.5" />)}
      </span>
      <span className="flex-1">{label}</span>
      <span className="text-muted">{price}</span>
    </button>
  );
}
