"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Role } from "@/lib/types";

const LINKS: { href: string; label: string; roles: Role[] }[] = [
  { href: "/staff/admin/reports", label: "Reports", roles: ["admin"] },
  { href: "/staff/counter", label: "Counter", roles: ["cashier", "admin"] },
  { href: "/staff/verify", label: "Verify", roles: ["cashier", "admin"] },
  { href: "/staff/handover", label: "Hand-over", roles: ["cashier", "admin"] },
  { href: "/staff/queue", label: "Queue", roles: ["barista", "cashier", "admin"] },
  { href: "/staff/stock", label: "Stock", roles: ["barista", "cashier", "admin"] },
  { href: "/staff/admin/orders", label: "Orders", roles: ["admin"] },
  { href: "/staff/admin/menu", label: "Menu", roles: ["admin"] },
  { href: "/staff/admin/recipes", label: "Recipes", roles: ["admin"] },
  { href: "/staff/admin/restock", label: "Restock", roles: ["admin"] },
  { href: "/staff/admin/staff", label: "Staff", roles: ["admin"] },
  { href: "/staff/admin/settings", label: "Settings", roles: ["admin"] },
  { href: "/staff/admin/audit", label: "Audit log", roles: ["admin"] },
];

/** Section pills, black when selected (the app's chip style). The selected pill scrolls into view. */
export function StaffNav({ role }: { role: Role }) {
  const path = usePathname();
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const on = bar.current?.querySelector<HTMLElement>("[aria-current=page]");
    on?.scrollIntoView({ inline: "center", block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [path]);
  return (
    <nav ref={bar} className="mx-auto flex [scrollbar-width:none] max-w-6xl gap-2 overflow-x-auto px-4 pb-3" aria-label="Staff sections">
      {LINKS.filter((l) => role === "admin" || l.roles.includes(role)).map((l) => {
        const active = path === l.href || path.startsWith(l.href + "/");
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
            className={`chip press whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold ${active ? "bg-ink text-mist" : "bg-card text-ink"}`}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
