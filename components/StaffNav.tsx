"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/lib/types";

const LINKS: { href: string; label: string; roles: Role[] }[] = [
  { href: "/staff/counter", label: "Counter", roles: ["cashier", "admin"] },
  { href: "/staff/verify", label: "Verify", roles: ["cashier", "admin"] },
  { href: "/staff/handover", label: "Hand-over", roles: ["cashier", "admin"] },
  { href: "/staff/queue", label: "Queue", roles: ["barista", "cashier", "admin"] },
  { href: "/staff/stock", label: "Stock", roles: ["barista", "cashier", "admin"] },
  { href: "/staff/admin/reports", label: "Reports", roles: ["admin"] },
  { href: "/staff/admin/orders", label: "Orders", roles: ["admin"] },
  { href: "/staff/admin/menu", label: "Menu", roles: ["admin"] },
  { href: "/staff/admin/recipes", label: "Recipes", roles: ["admin"] },
  { href: "/staff/admin/restock", label: "Restock", roles: ["admin"] },
  { href: "/staff/admin/staff", label: "Staff", roles: ["admin"] },
  { href: "/staff/admin/audit", label: "Audit log", roles: ["admin"] },
];

export function StaffNav({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2 pb-2" aria-label="Staff sections">
      {LINKS.filter((l) => l.roles.includes(role)).map((l) => {
        const active = path === l.href || path.startsWith(l.href + "/");
        return (
          <Link key={l.href} href={l.href}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${active ? "bg-caramel text-espresso" : "text-foam/80 hover:bg-foam/10"}`}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
