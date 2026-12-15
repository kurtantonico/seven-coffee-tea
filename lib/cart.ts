"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { CartLine } from "./types";

/** A cart line plus what the screen shows. The server re-prices everything from the database. */
export type CartItem = CartLine & { name: string; sizeName: string; unitPrice: number; addonNames: string[] };

const KEY = "s7-cart";
export const CART_ADDED_EVENT = "s7:cart-added";

function sameLine(a: CartLine, b: CartLine) {
  return a.productId === b.productId && a.sizeId === b.sizeId &&
    [...a.addonIds].sort().join() === [...b.addonIds].sort().join();
}

export function addLine(lines: CartItem[], line: CartItem): CartItem[] {
  const i = lines.findIndex((l) => sameLine(l, line));
  if (i === -1) return [...lines, line];
  return lines.map((l, j) => (j === i ? { ...l, qty: l.qty + line.qty } : l));
}

export function cartTotals(lines: CartItem[]) {
  return lines.reduce((t, l) => ({ cups: t.cups + l.qty, subtotal: t.subtotal + l.unitPrice * l.qty }),
    { cups: 0, subtotal: 0 });
}

// ---- localStorage-backed store shared by every component on the page ----
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;
const EMPTY: CartItem[] = [];

function read(): CartItem[] {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    cache = [];
  }
  return cache!;
}

function write(lines: CartItem[]) {
  cache = lines;
  localStorage.setItem(KEY, JSON.stringify(lines));
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}

export function useCart() {
  const lines = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    lines,
    add: useCallback((line: CartItem) => {
      write(addLine(read(), line));
      // Lets the bottom-nav badge confirm the add where the cart lives.
      window.dispatchEvent(new CustomEvent(CART_ADDED_EVENT));
    }, []),
    setQty: useCallback((index: number, qty: number) =>
      write(qty < 1 ? read().filter((_, i) => i !== index) : read().map((l, i) => (i === index ? { ...l, qty } : l))), []),
    remove: useCallback((index: number) => write(read().filter((_, i) => i !== index)), []),
    clear: useCallback(() => write([]), []),
  };
}
