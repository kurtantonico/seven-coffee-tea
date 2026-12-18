import { requireStaff } from "@/lib/auth";
import { searchOrders } from "@/lib/staff-orders";
import { createServerSupabase } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";
import { OrdersAdminClient } from "./OrdersAdminClient";

export const metadata = { title: "Orders · Seven Coffee & Tea" };
const STATUSES: OrderStatus[] = ["awaiting_payment", "awaiting_verification", "received", "preparing", "ready", "picked_up", "out_for_delivery", "delivered", "cancelled"];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireStaff(["admin"]);
  const { q = "", status } = await searchParams;
  const s = STATUSES.includes(status as OrderStatus) ? (status as OrderStatus) : undefined;
  const orders = await searchOrders(await createServerSupabase(), q, s);
  return <OrdersAdminClient orders={orders} q={q} status={s} statuses={STATUSES} />;
}
