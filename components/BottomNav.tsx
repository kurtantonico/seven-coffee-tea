"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { CART_ADDED_EVENT, cartTotals, useCart } from "@/lib/cart";
import { BagIcon, HomeIcon, ReceiptIcon, UserIcon } from "./icons";

export const LAST_ORDER_KEY = "s7-last-order";

function lastOrder(): string | null {
  try { return localStorage.getItem(LAST_ORDER_KEY); } catch { return null; }
}

/** Floating pill nav, as in the reference: the active item is a white pill with a green icon circle. */
export function BottomNav() {
  const path = usePathname();
  const { lines } = useCart();
  const { cups } = cartTotals(lines);
  const token = useSyncExternalStore(() => () => {}, lastOrder, () => null);

  // Row 2: the badge pops when a drink is added, so the add lands where the cart lives.
  // Driven by the add event (not the count), so hydrating a saved cart never pops it.
  const badgeRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const pop = () => requestAnimationFrame(() => {
      const el = badgeRef.current;
      if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      el.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }],
        { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    });
    window.addEventListener(CART_ADDED_EVENT, pop);
    return () => window.removeEventListener(CART_ADDED_EVENT, pop);
  }, []);
  const items = [
    { href: "/", label: "Home", icon: HomeIcon, active: path === "/" },
    { href: token ? `/track/${token}` : "/orders", label: "Orders", icon: ReceiptIcon, active: path.startsWith("/track") || path === "/orders" },
    { href: "/checkout", label: "Cart", icon: BagIcon, active: path === "/checkout", badge: cups },
    { href: "/login", label: "Account", icon: UserIcon, active: false },
  ];
  // Checkout has its own sticky "Place order" bar, so the nav steps aside there.
  if (path === "/checkout") return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <ul className="flex items-center gap-1.5 rounded-full bg-card/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur">
        {items.map(({ href, label, icon: Icon, active, badge }) => (
          <li key={label}>
            <Link href={href} aria-label={label} aria-current={active ? "page" : undefined}
              className={`press relative flex h-12 items-center gap-2 rounded-full ${active ? "bg-ink pl-1 pr-5 text-mist" : "w-12 justify-center bg-surface text-ink"}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-full ${active ? "bg-brand text-mist" : ""}`}><Icon /></span>
              {active && <span className="text-sm font-semibold">{label}</span>}
              {!!badge && (
                <span ref={badgeRef} className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-lime px-1 text-xs font-bold text-mist">{badge}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
