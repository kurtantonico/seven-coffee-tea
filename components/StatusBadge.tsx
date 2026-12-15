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
  awaiting_payment: "bg-blush text-ink",
  awaiting_verification: "bg-blush text-ink",
  received: "bg-sky text-ink",
  preparing: "bg-peach text-ink",
  ready: "bg-mint text-ink",
  picked_up: "bg-ink/10 text-ink",
  out_for_delivery: "bg-mint text-ink",
  delivered: "bg-ink/10 text-ink",
  cancelled: "bg-alert/10 text-alert",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}
