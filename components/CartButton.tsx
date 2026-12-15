"use client";

import Link from "next/link";
import { cartTotals, useCart } from "@/lib/cart";
import { Peso } from "./Peso";

export function CartButton() {
  const { lines } = useCart();
  const { cups, subtotal } = cartTotals(lines);
  if (cups === 0) return <Link href="/cart" className="btn min-h-10 border border-foam/30 text-sm">Cart</Link>;
  return (
    <Link href="/cart" className="btn min-h-10 gap-2 bg-caramel text-sm text-espresso">
      Cart · {cups} <Peso value={subtotal} />
    </Link>
  );
}
