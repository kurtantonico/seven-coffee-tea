"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { CART_ADDED_EVENT, cartTotals, useCart } from "@/lib/cart";
import { BasketIcon, HeartIcon, HomeIcon, ReceiptIcon, UserIcon } from "./icons";

/**
 * Black floating nav with a curved notch holding a raised orange basket button, after the
 * reference. Each add pops the basket count, so the add lands where the basket lives.
 */
export function BottomNav() {
  const path = usePathname();
  const { lines } = useCart();
  const { cups } = cartTotals(lines);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const fabRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const pop = () => requestAnimationFrame(() => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const ease = "cubic-bezier(0.23, 1, 0.32, 1)";
      badgeRef.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], { duration: 300, easing: ease });
      fabRef.current?.animate([{ transform: "translateY(0)" }, { transform: "translateY(-6px)" }, { transform: "translateY(0)" }], { duration: 360, easing: ease });
    });
    window.addEventListener(CART_ADDED_EVENT, pop);
    return () => window.removeEventListener(CART_ADDED_EVENT, pop);
  }, []);

  if (path === "/checkout") return null;
  const left = [
    { href: "/", label: "Home", Icon: HomeIcon, on: path === "/" || path === "/explore" },
    { href: "/favorites", label: "Favorite", Icon: HeartIcon, on: path === "/favorites" },
  ];
  const right = [
    { href: "/orders", label: "Orders", Icon: ReceiptIcon, on: path === "/orders" || path.startsWith("/track") },
    { href: "/account", label: "Profile", Icon: UserIcon, on: path === "/account" || path === "/login" || path === "/signup" },
  ];
  const item = ({ href, label, Icon, on }: (typeof left)[number]) => (
    <Link key={label} href={href} aria-current={on ? "page" : undefined}
      className={`nav-item press flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium ${on ? "text-mist" : "text-mist/55"}`} data-on={on || undefined}>
      <Icon className="h-5 w-5" />{label}
    </Link>
  );
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3">
      <div className="relative w-full max-w-md drop-shadow-[0_12px_24px_rgb(0_0_0/0.28)]">
        {/* Two stretchy halves and a fixed notch piece, so the curve never distorts with width. */}
        <div className="flex h-[68px]">
          <div className="flex flex-1 items-center rounded-l-[34px] bg-ink pl-2">{left.map(item)}</div>
          <svg aria-hidden viewBox="0 0 120 68" className="-mx-px h-[68px] w-[120px] shrink-0 text-ink" fill="currentColor">
            {/* Concave cradle: r=37 around the button's centre (60,4), tangent shoulders into the top edge. */}
            <path d="M0 0 H10 C20 0 25.2 20 31.6 27.7 A37 37 0 0 0 88.4 27.7 C94.8 20 100 0 110 0 H120 V68 H0 Z" />
          </svg>
          <div className="flex flex-1 items-center rounded-r-[34px] bg-ink pr-2">{right.map(item)}</div>
        </div>
        <Link ref={fabRef} href="/cart" aria-label={`Basket${cups ? `, ${cups} items` : ""}`} aria-current={path === "/cart" ? "page" : undefined}
          className="press absolute -top-7 left-1/2 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full bg-pine text-mist shadow-lg shadow-pine/40">
          <BasketIcon className="h-6 w-6" />
          {cups > 0 && (
            <span ref={badgeRef} className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-xs font-bold text-mist ring-2 ring-mist">{cups}</span>
          )}
        </Link>
      </div>
    </nav>
  );
}
