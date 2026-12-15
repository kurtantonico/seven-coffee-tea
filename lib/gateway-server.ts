import "server-only";
import { createAdminSupabase } from "./supabase/admin";
import { checkoutPaidAmount, createCheckout } from "./paymongo";
import { siteUrl } from "./site";

/** Creates a PayMongo checkout for the order and records the pending payment. */
export async function startGatewayCheckout(orderId: string, trackingToken: string, amount: number) {
  const db = createAdminSupabase();
  const { data: o } = await db.from("orders").select("code").eq("id", orderId).single();
  try {
    const { checkoutId, url } = await createCheckout({ id: orderId, code: o?.code ?? "", amount, token: trackingToken }, await siteUrl());
    const { error } = await db.rpc("start_gateway_payment", { p_order: orderId, p_ref: checkoutId, p_amount: amount });
    if (error) return { trackingToken, error: error.message };
    return { trackingToken, redirectUrl: url };
  } catch (e) {
    return { trackingToken, error: (e as Error).message };
  }
}

/**
 * Asks PayMongo directly whether pending gateway payments for this order were paid.
 * Backs up the webhook (which cannot reach localhost) — mark_gateway_paid is idempotent.
 */
export async function syncGatewayPayments(orderId: string): Promise<void> {
  const db = createAdminSupabase();
  const { data: pending } = await db.from("payments").select("gateway_ref")
    .eq("order_id", orderId).eq("path", "gateway").eq("status", "pending");
  for (const p of pending ?? []) {
    const amount = await checkoutPaidAmount(p.gateway_ref!);
    if (amount) await db.rpc("mark_gateway_paid", { p_gateway_ref: p.gateway_ref, p_amount: amount });
  }
}
