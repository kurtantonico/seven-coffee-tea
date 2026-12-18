import { describe, expect, it } from "vitest";
import { buildNotifications, statusMessage } from "@/lib/notifications";

const o = (code: string, status: string, fulfilment = "pickup", created_at = "2026-12-18T02:00:00Z") =>
  ({ code, tracking_token: `t-${code}`, status, fulfilment, total: 100, created_at, pickup_at: null, items: "1× Latte" }) as never;

describe("notifications", () => {
  it("says what is happening to the order in plain words", () => {
    expect(statusMessage("awaiting_payment", "pickup")).toBe("Waiting for your payment.");
    expect(statusMessage("awaiting_verification", "pickup")).toBe("We're checking your GCash payment.");
    expect(statusMessage("received", "pickup")).toBe("Order received. The barista will start soon.");
    expect(statusMessage("preparing", "pickup")).toBe("Your drinks are being made.");
    expect(statusMessage("ready", "pickup")).toBe("Ready for pickup at the counter.");
    expect(statusMessage("ready", "delivery")).toBe("Ready. Waiting for the rider.");
    expect(statusMessage("out_for_delivery", "delivery")).toBe("On the way to you.");
    expect(statusMessage("delivered", "delivery")).toBe("Delivered. Enjoy!");
    expect(statusMessage("picked_up", "pickup")).toBe("Picked up. Enjoy!");
    expect(statusMessage("cancelled", "pickup")).toBe("This order was cancelled.");
  });

  it("puts orders in progress first and counts updates not seen yet", () => {
    const n = buildNotifications([o("A", "picked_up", "pickup", "2026-12-18T05:00:00Z"), o("B", "preparing"), o("C", "ready")], { B: "preparing", C: "preparing" });
    expect(n.items.map((i) => i.code)).toEqual(["B", "C", "A"]);
    expect(n.items.find((i) => i.code === "C")?.unseen).toBe(true);
    expect(n.items.find((i) => i.code === "A")?.unseen).toBe(true);
    expect(n.items.find((i) => i.code === "B")?.unseen).toBe(false);
    expect(n.unread).toBe(2);
  });

  it("has nothing unread once every status was seen", () => {
    expect(buildNotifications([o("B", "preparing")], { B: "preparing" }).unread).toBe(0);
  });
});
