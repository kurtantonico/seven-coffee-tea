import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Fulfilment, OrderStatus } from "./types";

export type StaffOrderItem = { name: string; size: string; qty: number; addons: string[] };
export type StaffOrder = {
  id: string; code: string; status: OrderStatus; fulfilment: Fulfilment; channel: "walk_in" | "online";
  customer: string; phone: string; address: string | null; pickupAt: string | null; createdAt: string;
  total: number; paid: number; bulk: boolean; cancelReason: string | null; items: StaffOrderItem[];
  dropoff: { lat: number; lng: number; km: number | null } | null;
};

const SELECT = "id, code, status, delivery_lat, delivery_lng, delivery_km, fulfilment, channel, customer_name, customer_phone, address, pickup_at, created_at, total, amount_paid, is_bulk, cancel_reason, order_items(product_name, size_name, qty, created_at, order_item_addons(name))";

type Row = {
  id: string; code: string; status: OrderStatus; fulfilment: Fulfilment; channel: "walk_in" | "online";
  customer_name: string; customer_phone: string; address: string | null; pickup_at: string | null; created_at: string;
  total: number; amount_paid: number; is_bulk: boolean; cancel_reason: string | null;
  delivery_lat: number | null; delivery_lng: number | null; delivery_km: number | null;
  order_items: { product_name: string; size_name: string; qty: number; created_at: string; order_item_addons: { name: string }[] }[];
};

export function toStaffOrder(r: Row): StaffOrder {
  return {
    id: r.id, code: r.code, status: r.status, fulfilment: r.fulfilment, channel: r.channel,
    customer: r.customer_name, phone: r.customer_phone, address: r.address, pickupAt: r.pickup_at, createdAt: r.created_at,
    total: r.total, paid: r.amount_paid, bulk: r.is_bulk, cancelReason: r.cancel_reason,
    dropoff: r.delivery_lat != null && r.delivery_lng != null
      ? { lat: Number(r.delivery_lat), lng: Number(r.delivery_lng), km: r.delivery_km == null ? null : Number(r.delivery_km) } : null,
    items: [...r.order_items].sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((i) => ({ name: i.product_name, size: i.size_name, qty: i.qty, addons: i.order_item_addons.map((a) => a.name) })),
  };
}

/** Orders in the given statuses, oldest due first (pickup time, else when it was placed). */
export async function ordersIn(supabase: SupabaseClient, statuses: OrderStatus[]): Promise<StaffOrder[]> {
  const { data, error } = await supabase.from("orders").select(SELECT).in("status", statuses).order("created_at").limit(200);
  if (error) throw new Error("Could not load orders.");
  return (data as unknown as Row[]).map(toStaffOrder)
    .sort((a, b) => (a.pickupAt ?? a.createdAt).localeCompare(b.pickupAt ?? b.createdAt));
}

/** Search for the admin Orders screen: by code (or part of it), newest first. */
export async function searchOrders(supabase: SupabaseClient, q: string, status?: OrderStatus): Promise<StaffOrder[]> {
  let query = supabase.from("orders").select(SELECT).order("created_at", { ascending: false }).limit(50);
  const term = q.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (term) query = query.ilike("code", `%${term}%`);
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new Error("Could not load orders.");
  return (data as unknown as Row[]).map(toStaffOrder);
}
