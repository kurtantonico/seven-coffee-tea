import { describe, expect, it } from "vitest";
import {
  cupCount, isBulk, isWithinShopHours, manilaDay, minDownPayment, validateCups, validatePickupTime,
} from "@/lib/rules";

describe("manilaDay", () => {
  it("uses the Manila calendar day, not UTC", () => {
    expect(manilaDay(new Date("2026-12-15T23:30:00Z"))).toBe("2026-12-16");
  });
});

describe("isWithinShopHours (Tue–Sat 6:30–19:00 Manila)", () => {
  it("opens at 6:30 and closes at 19:00 on a Tuesday", () => {
    expect(isWithinShopHours(new Date("2026-12-15T06:29:00+08:00"))).toBe(false);
    expect(isWithinShopHours(new Date("2026-12-15T06:30:00+08:00"))).toBe(true);
    expect(isWithinShopHours(new Date("2026-12-15T18:59:00+08:00"))).toBe(true);
    expect(isWithinShopHours(new Date("2026-12-15T19:00:00+08:00"))).toBe(false);
  });
  it("is closed on Monday and Sunday", () => {
    expect(isWithinShopHours(new Date("2026-12-14T10:00:00+08:00"))).toBe(false);
    expect(isWithinShopHours(new Date("2026-12-20T10:00:00+08:00"))).toBe(false);
  });
});

describe("cups and bulk", () => {
  it("counts cups across lines", () => {
    expect(cupCount([{ qty: 3 }, { qty: 7 }])).toBe(10);
  });
  it("treats 10 or more cups as bulk", () => {
    expect(isBulk(9)).toBe(false);
    expect(isBulk(10)).toBe(true);
  });
  it("validates cup limits", () => {
    expect(validateCups(0)).toBe("Add at least one drink.");
    expect(validateCups(31)).toBe("For orders above 30 cups, please message the shop.");
    expect(validateCups(30)).toBeNull();
  });
});

describe("minDownPayment", () => {
  it("is 50% rounded up to the centavo", () => {
    expect(minDownPayment(31000)).toBe(15500);
    expect(minDownPayment(31001)).toBe(15501);
  });
});

describe("validatePickupTime", () => {
  const now = new Date("2026-12-15T09:00:00+08:00");
  it("requires bulk orders 2 hours ahead", () => {
    expect(validatePickupTime(new Date("2026-12-15T10:59:00+08:00"), now, true))
      .toBe("Bulk orders must be scheduled at least 2 hours ahead.");
    expect(validatePickupTime(new Date("2026-12-15T11:00:00+08:00"), now, true)).toBeNull();
  });
  it("must be within shop hours", () => {
    expect(validatePickupTime(new Date("2026-12-15T19:30:00+08:00"), now, false))
      .toBe("Please choose a time within shop hours (Tue–Sat, 6:30 AM–7:00 PM).");
  });
  it("cannot be in the past", () => {
    expect(validatePickupTime(new Date("2026-12-15T08:00:00+08:00"), now, false))
      .toBe("Pickup time is in the past.");
  });
});

describe("validateDelivery (delivery is as soon as possible only)", () => {
  it("refuses a scheduled delivery", async () => {
    const { validateDelivery } = await import("@/lib/rules");
    expect(validateDelivery("later", false)).toBe("Delivery goes out as soon as your order is ready. Scheduling is for pickup.");
  });
  it("refuses bulk delivery and allows a normal ASAP delivery", async () => {
    const { validateDelivery } = await import("@/lib/rules");
    expect(validateDelivery("asap", true)).toBe("Bulk orders are pickup only, scheduled at least 2 hours ahead.");
    expect(validateDelivery("asap", false)).toBeNull();
  });
});
