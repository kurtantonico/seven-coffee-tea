import { describe, expect, it } from "vitest";
import { addLine, cartTotals, type CartItem } from "@/lib/cart";

const latte: CartItem = {
  productId: "p1", sizeId: "s1", addonIds: ["a2", "a1"], qty: 1,
  name: "Café Latte", sizeName: "Regular", unitPrice: 17500, addonNames: ["Extra shot", "Oat milk"],
};

describe("cart", () => {
  it("merges identical lines (same product, size and add-ons in any order)", () => {
    const once = addLine([], latte);
    const twice = addLine(once, { ...latte, addonIds: ["a1", "a2"] });
    expect(twice).toHaveLength(1);
    expect(twice[0].qty).toBe(2);
  });
  it("keeps different add-ons as separate lines", () => {
    expect(addLine(addLine([], latte), { ...latte, addonIds: [] })).toHaveLength(2);
  });
  it("totals cups and centavos", () => {
    expect(cartTotals([{ ...latte, qty: 3 }, { ...latte, sizeId: "s2", unitPrice: 12000, qty: 2 }]))
      .toEqual({ cups: 5, subtotal: 17500 * 3 + 12000 * 2 });
  });
});
