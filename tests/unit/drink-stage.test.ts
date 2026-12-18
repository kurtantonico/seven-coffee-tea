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

import { showerParticles } from "@/lib/drink-stage";
describe("add-on shower", () => {
  const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };
  it("makes a burst of pieces that fall into the cup's mouth", () => {
    const ps = showerParticles(seq([0, 0.5, 1, 0.25]), 16);
    expect(ps).toHaveLength(16);
    for (const p of ps) {
      expect(p.x).toBeGreaterThanOrEqual(30); expect(p.x).toBeLessThanOrEqual(70);   // % across the photo
      expect(p.endX).toBeGreaterThanOrEqual(40); expect(p.endX).toBeLessThanOrEqual(60); // into the cup
      expect(p.delay).toBeGreaterThanOrEqual(0); expect(p.delay).toBeLessThanOrEqual(260);
      expect(p.duration).toBeGreaterThanOrEqual(520); expect(p.duration).toBeLessThanOrEqual(760);
    }
  });
  it("finishes within a second so adding stays quick", () => {
    const ps = showerParticles(Math.random, 18);
    expect(Math.max(...ps.map((p) => p.delay + p.duration))).toBeLessThanOrEqual(1020);
  });
});
