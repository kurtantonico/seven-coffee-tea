import { describe, expect, it } from "vitest";
import { canTransition, nextActions } from "@/lib/status";

describe("canTransition", () => {
  it("lets baristas start and finish drinks only", () => {
    expect(canTransition("barista", "received", "preparing")).toBe(true);
    expect(canTransition("barista", "preparing", "ready")).toBe(true);
    expect(canTransition("barista", "ready", "picked_up")).toBe(false);
  });
  it("lets cashiers hand over", () => {
    expect(canTransition("cashier", "ready", "picked_up")).toBe(true);
    expect(canTransition("cashier", "ready", "out_for_delivery")).toBe(true);
    expect(canTransition("cashier", "out_for_delivery", "delivered")).toBe(true);
    expect(canTransition("cashier", "received", "cancelled")).toBe(false);
  });
  it("lets only the admin cancel, and only before preparing", () => {
    expect(canTransition("admin", "received", "cancelled")).toBe(true);
    expect(canTransition("admin", "preparing", "cancelled")).toBe(false);
    expect(canTransition("admin", "received", "preparing")).toBe(true);
  });
});

describe("nextActions", () => {
  it("offers the right hand-over step for pickup vs delivery", () => {
    expect(nextActions("cashier", "ready", "delivery")).toEqual(["out_for_delivery"]);
    expect(nextActions("cashier", "ready", "pickup")).toEqual(["picked_up"]);
  });
});
