import { isOngoing } from "./order-status";
import type { Fulfilment, OrderStatus } from "./types";

/** What the bell on Home shows: one update per recent order, in plain words. */
export type NotifiableOrder = {
  code: string; tracking_token: string; status: OrderStatus; fulfilment: Fulfilment; created_at: string; items: string | null;
};
export type Notification = NotifiableOrder & { message: string; ongoing: boolean; unseen: boolean };

export function statusMessage(status: OrderStatus, fulfilment: Fulfilment): string {
  switch (status) {
    case "awaiting_payment": return "Waiting for your payment.";
    case "awaiting_verification": return "We're checking your GCash payment.";
    case "received": return "Order received. The barista will start soon.";
    case "preparing": return "Your drinks are being made.";
    case "ready": return fulfilment === "delivery" ? "Ready. Waiting for the rider." : "Ready for pickup at the counter.";
    case "out_for_delivery": return "On the way to you.";
    case "delivered": return "Delivered. Enjoy!";
    case "picked_up": return "Picked up. Enjoy!";
    case "cancelled": return "This order was cancelled.";
  }
}

/** Orders in progress first, then newest; `seen` maps order code → the status last shown. */
export function buildNotifications(orders: NotifiableOrder[], seen: Record<string, string>) {
  const items: Notification[] = orders
    .map((o) => ({ ...o, message: statusMessage(o.status, o.fulfilment), ongoing: isOngoing(o.status), unseen: seen[o.code] !== o.status }))
    .sort((a, b) => Number(b.ongoing) - Number(a.ongoing) || b.created_at.localeCompare(a.created_at));
  return { items, unread: items.filter((i) => i.unseen).length };
}
