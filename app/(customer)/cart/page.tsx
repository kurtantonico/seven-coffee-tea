"use client";

import Link from "next/link";
import { Peso } from "@/components/Peso";
import { cartTotals, useCart } from "@/lib/cart";
import { isBulk, validateCups } from "@/lib/rules";

export default function CartPage() {
  const { lines, setQty, remove } = useCart();
  const { cups, subtotal } = cartTotals(lines);
  const cupError = cups > 0 ? validateCups(cups) : null;

  if (lines.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-4 py-10 text-center">
        <p className="text-lg font-semibold">Your cart is empty.</p>
        <Link href="/" className="btn-primary">Browse the menu</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your cart</h1>
        {isBulk(cups) && <span className="rounded-full bg-lime px-3 py-1 text-sm font-semibold">Bulk order</span>}
      </div>
      <ul className="flex flex-col gap-3">
        {lines.map((l, i) => (
          <li key={`${l.sizeId}-${l.addonIds.join()}`} className="card flex flex-col gap-3">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold">{l.name} <span className="font-normal text-muted">· {l.sizeName}</span></p>
                {l.addonNames.length > 0 && <p className="text-sm text-muted">+ {l.addonNames.join(", ")}</p>}
              </div>
              <Peso value={l.unitPrice * l.qty} className="font-semibold" />
            </div>
            <div className="flex items-center justify-between">
              <button className="text-sm font-medium text-alert underline" onClick={() => remove(i)}>Remove</button>
              <div className="flex items-center gap-3">
                <button className="btn-ghost w-12" onClick={() => setQty(i, l.qty - 1)} aria-label={`One less ${l.name}`}>−</button>
                <span className="w-6 text-center font-bold tabular-nums">{l.qty}</span>
                <button className="btn-ghost w-12" onClick={() => setQty(i, l.qty + 1)} aria-label={`One more ${l.name}`}>+</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {isBulk(cups) && !cupError && (
        <p className="rounded-2xl bg-lime p-3 text-sm text-mist">
          Bulk orders (10–30 cups) must be scheduled at least 2 hours ahead and need at least a 50% down payment.
        </p>
      )}
      {cupError && <p role="alert" className="rounded-xl bg-alert/10 p-3 text-sm font-medium text-alert">{cupError}</p>}
      <div className="card flex items-center justify-between">
        <span>{cups} {cups === 1 ? "cup" : "cups"} · Subtotal</span>
        <Peso value={subtotal} className="text-xl font-bold" />
      </div>
      {cupError ? <span className="btn-primary opacity-40">Checkout</span> : <Link href="/checkout" className="btn-primary">Checkout</Link>}
      <Link href="/" className="btn-ghost">Add more drinks</Link>
    </div>
  );
}
