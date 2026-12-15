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
  awaiting_payment: "bg-blush text-mist",
  awaiting_verification: "bg-blush text-mist",
  received: "bg-olive text-mist",
  preparing: "bg-lime text-mist",
  ready: "bg-brand text-mist",
  picked_up: "bg-ink/10 text-ink",
  out_for_delivery: "bg-brand text-mist",
  delivered: "bg-ink/10 text-ink",
  cancelled: "bg-alert/10 text-alert",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}
