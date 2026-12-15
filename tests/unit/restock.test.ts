import { describe, expect, it } from "vitest";
import { restockList } from "@/lib/restock";

describe("restockList", () => {
  it("lists supplies below target with the amount to buy", () => {
    expect(restockList([
      { id: "a", name: "Milk", unit: "L", qty: 3, target: 10 },
      { id: "b", name: "Cups", unit: "pcs", qty: 200, target: 150 },
    ])).toEqual([{ id: "a", name: "Milk", unit: "L", qty: 3, suggested: 7 }]);
  });
});
