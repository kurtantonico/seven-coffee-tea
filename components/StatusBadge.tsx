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
  awaiting_payment: "bg-brand/25 text-ink",
  awaiting_verification: "bg-brand/25 text-ink",
  received: "bg-sky-100 text-sky-900",
  preparing: "bg-amber-100 text-amber-900",
  ready: "bg-leaf/15 text-leaf",
  picked_up: "bg-ink/10 text-ink",
  out_for_delivery: "bg-leaf/15 text-leaf",
  delivered: "bg-ink/10 text-ink",
  cancelled: "bg-alert/10 text-alert",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}
