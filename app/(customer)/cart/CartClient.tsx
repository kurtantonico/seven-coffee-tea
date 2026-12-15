"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, type CSSProperties } from "react";
import { DrinkImage } from "@/components/DrinkImage";
import { ArrowLeftIcon, BasketIcon, MinusIcon, PlusIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { SwipeToConfirm } from "@/components/SwipeToConfirm";
import { cartTotals, useCart } from "@/lib/cart";
import type { Menu } from "@/lib/menu-types";
import { repriceCart } from "@/lib/reprice";
import { tileFor } from "@/lib/tiles";

/**
 * Cart, after the reference: a black sheet rising from the bottom with the drinks, a white
 * notched totals card, and swipe-to-checkout. Delivery fee and payment come on the next step.
 */
export function CartClient({ menu }: { menu: Menu }) {
  const router = useRouter();
  const cart = useCart();
  const { lines } = useMemo(() => repriceCart(cart.lines, menu), [cart.lines, menu]);
  const { cups, subtotal } = cartTotals(lines);
  const all = menu.categories.flatMap((c) => c.products);
  const look = (productId: string) => {
    const i = all.findIndex((p) => p.id === productId);
    const p = all[i];
    return { tile: tileFor(Math.max(0, i)), img: p?.imageUrl ?? null, cat: menu.categories.find((c) => c.id === p?.categoryId)?.name };
  };
  const rawIndex = (sizeId: string, addonIds: string[]) =>
    cart.lines.findIndex((l) => l.sizeId === sizeId && [...l.addonIds].sort().join() === [...addonIds].sort().join());
  const stack = [...new Set(lines.map((l) => l.productId))].slice(0, 3);

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col">
      <div className="mb-6 flex items-center">
        <Link href="/" aria-label="Back" className="press flex h-14 w-14 items-center justify-center rounded-full border border-ink/10"><ArrowLeftIcon /></Link>
        <h1 className="flex-1 pr-14 text-center text-[28px]">Cart</h1>
      </div>

      {lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-24 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-peach"><BasketIcon className="h-9 w-9" /></span>
          <h2 className="text-2xl">Your cart is empty</h2>
          <p className="text-sm text-muted">Add a drink to get started.</p>
          <Link href="/" className="btn-primary w-full max-w-xs">Browse the menu</Link>
        </div>
      ) : (
        <div className="cart-sheet -mx-4 -mb-32 flex flex-1 flex-col rounded-t-[44px] bg-ink px-4 pb-36 pt-8 text-mist">
          <span aria-hidden className="mx-auto -mt-4 mb-5 h-1 w-12 rounded-full bg-mist/25" />
          <ul className="flex flex-col gap-4">
            {lines.map((l, n) => {
              const { tile, img, cat } = look(l.productId);
              const i = rawIndex(l.sizeId, l.addonIds);
              return (
                <li key={`${l.sizeId}-${l.addonIds.join()}`} className="cart-row flex items-center gap-4" style={{ "--d": `${120 + n * 60}ms` } as CSSProperties}>
                  <span className={`flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-full ${tile}`}>
                    <DrinkImage src={img} name={l.name} category={cat} className="mt-3 h-20 w-auto" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-semibold">{l.name}</p>
                    <p className="truncate text-sm text-mist/70">{l.sizeName}{l.addonNames.length > 0 && ` · ${l.addonNames.join(", ")}`}</p>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <button type="button" aria-label={`One more ${l.name}`} onClick={() => cart.setQty(i, l.qty + 1)}
                        className="press flex h-7 w-7 items-center justify-center rounded-full bg-mist text-ink"><PlusIcon className="h-3.5 w-3.5" /></button>
                      <span key={l.qty} className="qty-roll w-4 text-center font-semibold tabular-nums" aria-live="polite">{l.qty}</span>
                      <button type="button" aria-label={l.qty === 1 ? `Remove ${l.name}` : `One less ${l.name}`} onClick={() => cart.setQty(i, l.qty - 1)}
                        className="press flex h-7 w-7 items-center justify-center rounded-full bg-mist/25 text-mist"><MinusIcon className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  <span className="rounded-full bg-mist px-3 py-1.5 text-sm font-semibold text-ink"><Peso value={l.unitPrice * l.qty} /></span>
                </li>
              );
            })}
          </ul>

          <div className="cart-row ticket relative mt-8 overflow-hidden rounded-[32px] bg-mist p-6 text-ink" style={{ "--d": `${180 + lines.length * 60}ms` } as CSSProperties}>
            <div className="flex items-center justify-between border-b border-ink/10 pb-4 text-sm">
              <span>{cups} {cups === 1 ? "drink" : "drinks"}</span>
              <span className="text-muted">Delivery fee at checkout</span>
            </div>
            <p className="mt-4 text-lg">Total amount</p>
            <Peso key={subtotal} value={subtotal} className="qty-roll block text-[40px] font-bold tracking-tight" />
            <div aria-hidden className="pointer-events-none absolute -bottom-6 right-0 flex">
              {stack.map((id, k) => { const { img, cat } = look(id); return (
                <DrinkImage key={id} src={img} name="" category={cat} className={`h-28 w-auto ${k === 0 ? "rotate-[-10deg]" : k === 1 ? "-ml-8 rotate-[6deg]" : "-ml-8 rotate-[14deg]"}`} />
              ); })}
            </div>
          </div>

          <div className="cart-row mt-6" style={{ "--d": `${240 + lines.length * 60}ms` } as CSSProperties}>
            <SwipeToConfirm label="Checkout" onConfirm={() => router.push("/checkout")} />
          </div>
        </div>
      )}
    </div>
  );
}
