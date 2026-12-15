import { describe, expect, it } from "vitest";
import { lineTotal, orderTotal } from "@/lib/pricing";

describe("pricing", () => {
  it("lineTotal adds add-ons to the size price, times quantity", () => {
    expect(lineTotal(12000, [2000, 1500], 2)).toBe(31000);
  });
  it("orderTotal sums lines plus the delivery fee", () => {
    expect(orderTotal([31000, 9000], 5000)).toBe(45000);
  });
});
