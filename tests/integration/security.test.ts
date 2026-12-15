import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anon, cleanupTestOrders, closeDb, db, signInAs, TEST_DRINK, showTestDrink, hideTestDrink } from "./helpers";

let cashier: SupabaseClient;
let barista: SupabaseClient;
let boss: SupabaseClient;
let orderId: string;

beforeAll(async () => {
  await showTestDrink();
  cashier = await signInAs("cashier");
  barista = await signInAs("barista");
  boss = await signInAs("admin");
  const [size] = await db()`select s.id from public.product_sizes s join public.products p on p.id = s.product_id
                            where p.name = ${TEST_DRINK} and s.name = 'Regular'`;
  const { data, error } = await cashier.rpc("create_walkin_order", {
    p: { items: [{ size_id: size.id, addon_ids: [], qty: 1 }], customer_name: "TEST Security",
         payment: { method: "cash", amount: 12000 } },
  });
  if (error) throw error;
  orderId = data.order_id;
});

afterAll(async () => {
  await hideTestDrink();
  await cleanupTestOrders();
  await closeDb();
});

describe("row-level security", () => {
  it("anon cannot read orders or payments", async () => {
    for (const table of ["orders", "payments", "order_items", "staff_profiles", "expenses", "supplies"]) {
      const { data } = await anon().from(table).select("id").limit(5);
      expect(data ?? []).toEqual([]);
    }
  });

  it("anon can read menu", async () => {
    const { data, error } = await anon().from("products").select("id, name, product_sizes(price)").eq("active", true);
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThanOrEqual(12);
    const { data: s } = await anon().from("public_settings").select("bulk_lead_hours, min_down_percent").single();
    expect(s).toEqual({ bulk_lead_hours: 2, min_down_percent: 50 });
  });

  it("anon cannot write anything", async () => {
    const { error } = await anon().from("categories").insert({ name: "TEST hack" });
    expect(error).not.toBeNull();
    const { data } = await anon().from("products").update({ name: "hacked" }).eq("name", TEST_DRINK).select();
    expect(data ?? []).toEqual([]);
  });

  it("staff cannot update orders directly", async () => {
    const { data } = await barista.from("orders").update({ status: "ready" }).eq("id", orderId).select();
    expect(data ?? []).toEqual([]);
    const [o] = await db()`select status from public.orders where id = ${orderId}`;
    expect(o.status).toBe("received");
  });

  it("staff can read orders", async () => {
    const { data } = await barista.from("orders").select("id").eq("id", orderId);
    expect(data).toEqual([{ id: orderId }]);
  });

  it("audit row on cancel", async () => {
    expect((await boss.rpc("cancel_order", { p_order: orderId, p_reason: "TEST audit check" })).error).toBeNull();
    const rows = await db()`select actor_label, new->>'status' status from public.audit_log
                            where table_name = 'orders' and row_id = ${orderId} order by at desc limit 1`;
    expect(rows[0]).toEqual({ actor_label: "test-admin", status: "cancelled" });
  });

  it("cashier cannot read audit_log", async () => {
    const { data } = await cashier.from("audit_log").select("id").limit(1);
    expect(data ?? []).toEqual([]);
    const { data: adminRows } = await boss.from("audit_log").select("id").limit(1);
    expect(adminRows!.length).toBe(1);
  });

  it("payment-proofs bucket is private and image-only", async () => {
    const [b] = await db()`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'payment-proofs'`;
    expect(b.public).toBe(false);
    expect(Number(b.file_size_limit)).toBe(5 * 1024 * 1024);
    expect([...b.allowed_mime_types].sort()).toEqual(["image/jpeg", "image/png", "image/webp"]);
  });
});
