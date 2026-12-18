import type { CartItem } from "./cart";
import type { Menu } from "./menu-types";

/** Re-prices saved cart lines against the current menu. Lines no longer on the menu are dropped. */
export function repriceCart(lines: CartItem[], menu: Menu): { lines: CartItem[]; dropped: string[] } {
  const sizes = new Map(menu.categories.flatMap((c) => c.products.flatMap((p) => p.sizes.map((s) => [s.id, { p, s }] as const))));
  const addons = new Map(menu.addons.map((a) => [a.id, a]));
  const kept: CartItem[] = [];
  const dropped: string[] = [];
  for (const l of lines) {
    const hit = sizes.get(l.sizeId);
    if (!hit || hit.p.id !== l.productId || l.addonIds.some((id) => !addons.has(id) || !hit.p.addonIds.includes(id))) { dropped.push(l.name); continue; }
    const chosen = l.addonIds.map((id) => addons.get(id)!);
    kept.push({ ...l, name: hit.p.name, sizeName: hit.s.name, unitPrice: hit.s.price + chosen.reduce((s, a) => s + a.price, 0), addonNames: chosen.map((a) => a.name) });
  }
  return { lines: kept, dropped };
}
