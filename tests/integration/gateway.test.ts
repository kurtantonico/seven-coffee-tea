import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { admin, cleanupTestOrders, closeDb, db, nextOpenSlot, TEST_DRINK, showTestDrink, hideTestDrink } from "./helpers";
import { createCheckout, gatewayEnabled } from "@/lib/paymongo";

let svc: SupabaseClient;
let size: string;

async function place() {
  const { data, error } = await svc.rpc("place_online_order", { p: {
    fulfilment: "pickup", pickup_at: nextOpenSlot(), customer_name: "TEST Gateway",
    customer_phone: "09171234567", items: [{ size_id: size, qty: 2 }],
  } });
  if (error) throw new Error(error.message);
  return data as { order_id: string; tracking_token: string; code: string; total: number; min_down: number };
}

beforeAll(async () => {
  await showTestDrink();
  svc = admin();
  const [r] = await db()`select s.id from public.product_sizes s join public.products p on p.id = s.product_id
                         where p.name = ${TEST_DRINK} and s.name = 'Regular'`;
  size = r.id;
});
afterAll(async () => { await hideTestDrink(); await cleanupTestOrders(); await closeDb(); });

describe("gateway payments", () => {
  it("start_gateway_payment enforces the down payment and mark_gateway_paid confirms once", async () => {
    const o = await place();
    const low = await svc.rpc("start_gateway_payment", { p_order: o.order_id, p_ref: "cs_test_low", p_amount: o.min_down - 1 });
    expect(low.error?.message).toMatch(/^Pay at least/);
    const ok = await svc.rpc("start_gateway_payment", { p_order: o.order_id, p_ref: `cs_test_${o.code}`, p_amount: o.min_down });
    expect(ok.error).toBeNull();
    await svc.rpc("mark_gateway_paid", { p_gateway_ref: `cs_test_${o.code}`, p_amount: o.min_down });
    await svc.rpc("mark_gateway_paid", { p_gateway_ref: `cs_test_${o.code}`, p_amount: o.min_down });
    const [row] = await db()`select status, amount_paid from public.orders where id = ${o.order_id}`;
    expect(row).toEqual({ status: "received", amount_paid: o.min_down });
  });

  it("customers cannot call start_gateway_payment directly", async () => {
    const { anon } = await import("./helpers");
    const { error } = await anon().rpc("start_gateway_payment", { p_order: crypto.randomUUID(), p_ref: "x", p_amount: 1 });
    expect(error).not.toBeNull();
  });

  it.runIf(gatewayEnabled())("PayMongo test API returns a GCash checkout page", async () => {
    const o = await place();
    const c = await createCheckout({ id: o.order_id, code: o.code, amount: o.total, token: o.tracking_token }, "https://example.test");
    expect(c.checkoutId).toMatch(/^cs_/);
    expect(c.url).toMatch(/^https:\/\/checkout\.paymongo\.com\//);
  });
});
