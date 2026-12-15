"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CART_ADDED_EVENT, cartTotals, useCart } from "@/lib/cart";
import { BagIcon } from "./icons";
import { Peso } from "./Peso";

/**
 * "View basket" bar that slides up above the bottom nav once the cart has something in it.
 * Each add gives the count a short pop, confirming the drink landed in the basket.
 */
export function BasketBar() {
  const { lines } = useCart();
  const { cups, subtotal } = cartTotals(lines);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const pop = () => requestAnimationFrame(() => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      countRef.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }],
        { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    });
    window.addEventListener(CART_ADDED_EVENT, pop);
    return () => window.removeEventListener(CART_ADDED_EVENT, pop);
  }, []);

  if (cups === 0) return null;
  return (
    <div className="basket-bar fixed inset-x-0 bottom-[88px] z-30 flex justify-center px-4">
      <Link href="/checkout"
        className="press flex h-14 w-full max-w-md items-center gap-3 rounded-full bg-brand pl-2 pr-5 text-mist shadow-2xl shadow-black/40">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-mist/15">
          <BagIcon />
          <span ref={countRef} className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-mist px-1 text-xs font-bold text-ink">{cups}</span>
        </span>
        <span className="flex-1 font-semibold">View basket</span>
        <Peso value={subtotal} className="font-bold" />
      </Link>
    </div>
  );
}
