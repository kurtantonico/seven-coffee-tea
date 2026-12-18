import { describe, expect, it } from "vitest";
import { repriceCart } from "@/lib/reprice";
import type { Menu } from "@/lib/menu-types";

const menu: Menu = {
  categories: [{ id: "c", name: "Coffee", products: [{ id: "p1", name: "Latte", description: "", imageUrl: null, categoryId: "c",
    sizes: [{ id: "s1", name: "Regular", price: 15000, isDefault: true }], addonIds: ["a1"] }] }],
  addons: [{ id: "a1", name: "Extra shot", price: 2500 }],
};

describe("repriceCart", () => {
  it("uses today's prices, not the saved ones", () => {
    const { lines } = repriceCart([{ productId: "p1", sizeId: "s1", addonIds: ["a1"], qty: 2, name: "Latte", sizeName: "Regular", unitPrice: 1, addonNames: [] }], menu);
    expect(lines[0].unitPrice).toBe(17500);
    expect(lines[0].addonNames).toEqual(["Extra shot"]);
  });
  it("drops drinks that left the menu", () => {
    const r = repriceCart([{ productId: "gone", sizeId: "x", addonIds: [], qty: 1, name: "Old drink", sizeName: "R", unitPrice: 100, addonNames: [] }], menu);
    expect(r.lines).toEqual([]);
    expect(r.dropped).toEqual(["Old drink"]);
  });
  it("drops a line whose add-on this drink no longer offers", () => {
    const narrow: Menu = { ...menu, categories: [{ ...menu.categories[0], products: [{ ...menu.categories[0].products[0], addonIds: [] }] }] };
    const r = repriceCart([{ productId: "p1", sizeId: "s1", addonIds: ["a1"], qty: 1, name: "Latte", sizeName: "Regular", unitPrice: 1, addonNames: [] }], narrow);
    expect(r.lines).toHaveLength(0);
    expect(r.dropped).toEqual(["Latte"]);
  });
});
