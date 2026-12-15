import type { OrderStatus } from "@/lib/types";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  awaiting_payment: "Waiting for payment",
  awaiting_verification: "Awaiting verification",
  received: "Received",
  preparing: "Preparing",
  ready: "Ready",
  picked_up: "Picked up",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const TONE: Record<OrderStatus, string> = {
  awaiting_payment: "bg-caramel/25 text-espresso",
  awaiting_verification: "bg-caramel/25 text-espresso",
  received: "bg-sky-100 text-sky-900",
  preparing: "bg-amber-100 text-amber-900",
  ready: "bg-leaf/15 text-leaf",
  picked_up: "bg-espresso/10 text-espresso",
  out_for_delivery: "bg-leaf/15 text-leaf",
  delivered: "bg-espresso/10 text-espresso",
  cancelled: "bg-alert/10 text-alert",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}
