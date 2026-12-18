import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { admin, anon, cleanupTestOrders, closeDb, db, nextOpenSlot, signInAs, TEST_DRINK, showTestDrink, hideTestDrink } from "./helpers";

let svc: SupabaseClient;
let cashier: SupabaseClient;
let barista: SupabaseClient;
let boss: SupabaseClient;
let productId: string;
let sizeId: string;
let addonId: string;

const order = (extra: object, qty = 1, addon_ids: string[] = []) => ({
  fulfilment: "delivery", address: "TEST 1 Street", customer_name: "TEST Delivery", customer_phone: "09171234567",
  items: [{ size_id: sizeId, addon_ids, qty }], pickup_at: "", ...extra,
});

beforeAll(async () => {
  await showTestDrink();
  svc = admin();
  cashier = await signInAs("cashier");
  barista = await signInAs("barista");
  boss = await signInAs("admin");
  const [r] = await db()`select p.id pid, s.id sid from public.products p join public.product_sizes s on s.product_id = p.id
                         where p.name = ${TEST_DRINK} and s.name = 'Regular'`;
  productId = r.pid; sizeId = r.sid;
  [{ id: addonId }] = await db()`select id from public.addons where active order by name limit 1`;
});

afterAll(async () => {
  await db()`delete from public.product_addons where product_id = ${productId}`;
  // test-only cleanup of drinks made by the "new drink" test
  const made = (await db()`select id from public.products where name like 'TEST New %'`).map((r) => r.id);
  if (made.length) {
    const sizes = (await db()`select id from public.product_sizes where product_id in ${db()(made)}`).map((r) => r.id);
    await db()`delete from public.audit_log where row_id in ${db()([...made, ...sizes])}`;
    await db()`delete from public.product_addons where product_id in ${db()(made)}`;
    if (sizes.length) await db()`delete from public.product_sizes where id in ${db()(sizes)}`;
    await db()`delete from public.products where id in ${db()(made)}`;
  }
  await hideTestDrink();
  await cleanupTestOrders();
  await closeDb();
});

describe("delivery is as soon as possible only", () => {
  it("refuses a scheduled delivery", async () => {
    const { error } = await svc.rpc("place_online_order", { p: order({ pickup_at: nextOpenSlot() }) });
    expect(error?.message).toBe("Delivery goes out as soon as your order is ready. Scheduling is for pickup.");
  });

  it("refuses a bulk delivery", async () => {
    const { error } = await svc.rpc("place_online_order", { p: order({}, 12) });
    expect(error?.message).toBe("Bulk orders are pickup only, scheduled at least 2 hours ahead.");
  });

  it("still takes a scheduled pickup", async () => {
    const { error } = await svc.rpc("place_online_order", { p: order({ fulfilment: "pickup", address: "", pickup_at: nextOpenSlot() }) });
    expect(error).toBeNull();
  });
});

describe("add-ons per drink", () => {
  it("admin chooses which add-ons a drink offers; the menu can read them", async () => {
    const base = { id: productId, name: TEST_DRINK, description: "Test fixture", active: true };
    expect((await boss.rpc("upsert_product", { p: { ...base, addon_ids: [] } })).error).toBeNull();
    expect(await db()`select 1 from public.product_addons where product_id = ${productId}`).toHaveLength(0);
    expect((await boss.rpc("upsert_product", { p: { ...base, addon_ids: [addonId] } })).error).toBeNull();
    const { data } = await anon().from("product_addons").select("addon_id").eq("product_id", productId);
    expect(data).toEqual([{ addon_id: addonId }]);
  });

  it("an order cannot add an add-on the drink does not offer", async () => {
    await boss.rpc("upsert_product", { p: { id: productId, name: TEST_DRINK, description: "Test fixture", active: true, addon_ids: [] } });
    const { error } = await svc.rpc("place_online_order", { p: order({ fulfilment: "pickup", address: "", pickup_at: nextOpenSlot() }, 1, [addonId]) });
    expect(error?.message).toBe("That add-on is not available for this drink.");
  });

  it("a new drink can be created with its add-ons in one call", async () => {
    const [cat] = await db()`select id from public.categories order by sort limit 1`;
    const name = `TEST New ${Date.now()}`;
    const { data: id, error } = await boss.rpc("upsert_product", { p: {
      category_id: cat.id, name, description: "Made in a test", active: false, addon_ids: [addonId],
      sizes: [{ name: "Regular", price: 9900, is_default: true }],
    } });
    expect(error).toBeNull();
    const rows = await db()`select s.price, (select count(*)::int from public.product_addons a where a.product_id = p.id) addons
                            from public.products p join public.product_sizes s on s.product_id = p.id where p.id = ${id}`;
    expect(rows).toEqual([{ price: 9900, addons: 1 }]);
  });
});

describe("eta_history", () => {
  it("returns stage timestamps of a finished delivery order", async () => {
    const { data, error } = await cashier.rpc("create_walkin_order", {
      p: { items: [{ size_id: sizeId, addon_ids: [], qty: 3 }], customer_name: "TEST Eta", payment: { method: "cash", amount: 36000 } },
    });
    if (error) throw error;
    const id = data.order_id;
    await db()`update public.orders set fulfilment = 'delivery', address = 'TEST' where id = ${id}`;
    for (const [who, from, to] of [[barista, "received", "preparing"], [barista, "preparing", "ready"], [cashier, "ready", "out_for_delivery"], [cashier, "out_for_delivery", "delivered"]] as const) {
      const r = await who.rpc("set_order_status", { p_order: id, p_from: from, p_to: to });
      expect(r.error).toBeNull();
    }
    const { data: rows } = await svc.rpc("eta_history", { p_days: 1 });
    const row = (rows as { order_id: string; cups: number; delivered_at: string | null; received_at: string }[]).find((r) => r.order_id === id);
    expect(row?.cups).toBe(3);
    expect(row?.delivered_at).not.toBeNull();
    expect((await cashier.rpc("eta_history", { p_days: 1 })).error).not.toBeNull();
  });
});
