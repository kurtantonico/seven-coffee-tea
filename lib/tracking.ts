import "server-only";
import { createAdminSupabase } from "./supabase/admin";
import { etaForOrder, type EtaView } from "./eta-server";
import { syncGatewayPayments } from "./gateway-server";
import type { Fulfilment, OrderStatus } from "./types";

export type TrackedOrder = {
  orderId: string; code: string; status: OrderStatus; fulfilment: Fulfilment; pickupAt: string | null;
  total: number; amountPaid: number; balance: number; minDown: number; rejectReason: string | null;
  cancelReason: string | null; createdAt: string; payOnline: boolean;
  /** Delivery orders only: when it should arrive (GrabFood-style stage model, see lib/eta.ts). */
  eta: EtaView | null;
  /** Delivery orders: the customer's map pin. */
  dropoff: { lat: number; lng: number } | null;
  items: { name: string; size: string; qty: number; lineTotal: number; addons: string[] }[];
};

export async function getTrackedOrder(token: string, sync = true): Promise<TrackedOrder | null> {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const db = createAdminSupabase();
  // Order and settings load in parallel (they used to run one after the other).
  const [{ data: o }, { data: s }] = await Promise.all([
    db.from("orders")
        .select("id, code, status, fulfilment, pickup_at, delivery_lat, delivery_lng, delivery_km, total, amount_paid, cancel_reason, created_at, order_items(product_name, size_name, qty, line_total, created_at, order_item_addons(name)), payments(status, path, reject_reason, created_at)")
        .eq("tracking_token", token).maybeSingle(),
    db.from("settings").select("min_down_percent").eq("id", 1).single(),
  ]);
  if (!o) return null;
  if (sync && o.status === "awaiting_payment" && (o.payments ?? []).some((p: { status: string }) => p.status === "pending")) {
    await syncGatewayPayments(o.id);
    return getTrackedOrder(token, false);
  }
  const items = [...o.order_items].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((i) => ({
    name: i.product_name, size: i.size_name, qty: i.qty, lineTotal: i.line_total,
    addons: i.order_item_addons.map((a: { name: string }) => a.name),
  }));
  const km = o.delivery_km == null ? null : Number(o.delivery_km);
  const eta = await etaForOrder({ id: o.id, status: o.status, fulfilment: o.fulfilment, items, km }).catch(() => null);
  const dropoff = o.delivery_lat != null && o.delivery_lng != null ? { lat: Number(o.delivery_lat), lng: Number(o.delivery_lng) } : null;
  const latest = [...(o.payments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return {
    orderId: o.id, code: o.code, status: o.status, fulfilment: o.fulfilment, pickupAt: o.pickup_at,
    total: o.total, amountPaid: o.amount_paid, balance: o.total - o.amount_paid,
    minDown: Math.max(0, Math.ceil((o.total * (s?.min_down_percent ?? 50)) / 100) - o.amount_paid),
    rejectReason: o.status === "awaiting_payment" && latest?.status === "rejected" ? latest.reject_reason : null,
    cancelReason: o.cancel_reason, createdAt: o.created_at,
    payOnline: o.status === "awaiting_payment" && latest?.path === "gateway",
    items, eta, dropoff,
  };
}

/** The customer-facing view: everything except the internal order id. */
export function publicView(o: TrackedOrder): Omit<TrackedOrder, "orderId"> {
  const { orderId, ...rest } = o;
  void orderId;
  return rest;
}
