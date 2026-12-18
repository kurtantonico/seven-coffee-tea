import { describe, expect, it } from "vitest";
import { addonKind, sizeScale } from "@/lib/drink-stage";

describe("drink stage", () => {
  it("grows the cup from the smallest size to the largest", () => {
    expect(sizeScale(0, 3)).toBeCloseTo(0.88, 5);
    expect(sizeScale(1, 3)).toBeCloseTo(0.99, 5);
    expect(sizeScale(2, 3)).toBeCloseTo(1.1, 5);
    expect(sizeScale(0, 2)).toBeCloseTo(0.92, 5);
    expect(sizeScale(1, 2)).toBeCloseTo(1.08, 5);
  });
  it("keeps a one-size drink at full size", () => {
    expect(sizeScale(0, 1)).toBe(1);
  });
  it("picks an icon from the add-on's name", () => {
    expect(addonKind("Extra shot")).toBe("shot");
    expect(addonKind("Pearls")).toBe("pearls");
    expect(addonKind("Oat milk")).toBe("milk");
    expect(addonKind("Whipped cream")).toBe("cream");
    expect(addonKind("Caramel drizzle")).toBe("drizzle");
    expect(addonKind("Nata de coco")).toBe("other");
  });
});
