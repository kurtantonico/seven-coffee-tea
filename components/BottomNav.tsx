"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { cartTotals, useCart } from "@/lib/cart";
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
  const items = [
    { href: "/", label: "Home", icon: HomeIcon, active: path === "/" },
    { href: token ? `/track/${token}` : "/", label: "Orders", icon: ReceiptIcon, active: path.startsWith("/track") },
    { href: "/cart", label: "Cart", icon: BagIcon, active: path === "/cart" || path === "/checkout", badge: cups },
    { href: "/staff/login", label: "Staff", icon: UserIcon, active: false },
  ];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <ul className="flex items-center gap-1.5 rounded-full bg-card/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur">
        {items.map(({ href, label, icon: Icon, active, badge }) => (
          <li key={label}>
            <Link href={href} aria-label={label} aria-current={active ? "page" : undefined}
              className={`relative flex h-12 items-center gap-2 rounded-full transition ${active ? "bg-ink pl-1 pr-5 text-mist" : "w-12 justify-center bg-surface text-ink"}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-full ${active ? "bg-brand text-mist" : ""}`}><Icon /></span>
              {active && <span className="text-sm font-semibold">{label}</span>}
              {!!badge && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-lime px-1 text-xs font-bold text-mist">{badge}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
