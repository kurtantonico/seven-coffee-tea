import { describe, expect, it } from "vitest";
import { isOngoing } from "@/lib/order-status";

describe("isOngoing", () => {
  it("keeps orders the customer can still follow clickable", () => {
    for (const s of ["awaiting_payment", "awaiting_verification", "received", "preparing", "ready", "out_for_delivery"] as const)
      expect(isOngoing(s)).toBe(true);
  });
  it("treats finished orders as history only", () => {
    for (const s of ["picked_up", "delivered", "cancelled"] as const) expect(isOngoing(s)).toBe(false);
  });
});
