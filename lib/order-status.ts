import type { OrderStatus } from "./types";

/** Orders the customer can still open and follow: not yet picked up, delivered or cancelled. */
export function isOngoing(status: OrderStatus): boolean {
  return !["picked_up", "delivered", "cancelled"].includes(status);
}
