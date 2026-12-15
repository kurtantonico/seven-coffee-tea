import type { Fulfilment, OrderStatus, Role } from "./types";

type Move = `${OrderStatus}>${OrderStatus}`;

const BARISTA: Move[] = ["received>preparing", "preparing>ready"];
const CASHIER: Move[] = ["ready>picked_up", "ready>out_for_delivery", "out_for_delivery>delivered"];
const ADMIN_ONLY: Move[] = [
  "awaiting_payment>cancelled", "awaiting_verification>cancelled", "received>cancelled",
];

const ALLOWED: Record<Role, Set<Move>> = {
  barista: new Set(BARISTA),
  cashier: new Set(CASHIER),
  admin: new Set([...BARISTA, ...CASHIER, ...ADMIN_ONLY]),
};

export function canTransition(role: Role, from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED[role].has(`${from}>${to}`);
}

/** The forward steps (never cancel) a role can take from this status. */
export function nextActions(role: Role, status: OrderStatus, fulfilment: Fulfilment): OrderStatus[] {
  const forward: Record<OrderStatus, OrderStatus[]> = {
    awaiting_payment: [], awaiting_verification: [], cancelled: [], picked_up: [], delivered: [],
    received: ["preparing"],
    preparing: ["ready"],
    ready: fulfilment === "delivery" ? ["out_for_delivery"] : ["picked_up"],
    out_for_delivery: ["delivered"],
  };
  return forward[status].filter((to) => canTransition(role, status, to));
}
