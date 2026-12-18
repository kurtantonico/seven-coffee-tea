import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cleanupTestOrders, closeDb, db, signInAs, TEST_DRINK, showTestDrink, hideTestDrink } from "./helpers";

// Old days that hold no real shop data, so the sums below are exact.
const DAY_A = "2020-01-02";
const DAY_B = "2020-01-07";

let cashier: SupabaseClient;
let boss: SupabaseClient;
let sizeId: string;

async function walkin(pesos: number, method: "cash" | "gcash") {
  const { data, error } = await cashier.rpc("create_walkin_order", {
    p: { items: [{ size_id: sizeId, addon_ids: [], qty: Math.ceil(pesos / 12000) }], customer_name: "TEST Report",
         payment: { method, amount: pesos } },
  });
  if (error) throw error;
  return data.order_id as string;
}

async function cleanupDays() {
  await db()`delete from public.audit_log where table_name in ('expenses', 'gcash_reconciliations')
             and (new->>'spent_on' in ${db()([DAY_A, DAY_B])} or new->>'day' in ${db()([DAY_A, DAY_B])})`;
  await db()`delete from public.expenses where spent_on in ${db()([DAY_A, DAY_B])}`;
  await db()`delete from public.gcash_reconciliations where day in ${db()([DAY_A, DAY_B])}`;
}

beforeAll(async () => {
  await showTestDrink();
  cashier = await signInAs("cashier");
  boss = await signInAs("admin");
  const [s] = await db()`select s.id from public.product_sizes s join public.products p on p.id = s.product_id
                         where p.name = ${TEST_DRINK} and s.name = 'Regular'`;
  sizeId = s.id;
  await cleanupDays();
});

afterAll(async () => {
  await cleanupDays();
  await hideTestDrink();
  await cleanupTestOrders();
  await closeDb();
});

describe("reports", () => {
  it("daily_summary uses the Manila day", async () => {
    const id = await walkin(12000, "cash");
    await db()`update public.payments set paid_at = '2020-01-01T23:30:00Z' where order_id = ${id}`;
    const day = async (d: string) => (await boss.rpc("daily_summary", { p_day: d })).data;
    expect((await day(DAY_A)).by_method.cash).toBe(12000);
    expect((await day("2020-01-01")).by_method.cash).toBe(0);
  });

  it("reconciliation compares only shop GCash, not the gateway", async () => {
    const counter = await walkin(10000, "gcash");
    const qr = await walkin(20000, "gcash");
    const gw = await walkin(30000, "gcash");
    await db()`update public.payments set paid_at = '2020-01-07T02:00:00Z' where order_id in ${db()([counter, qr, gw])}`;
    await db()`update public.payments set path = 'qr', status = 'verified' where order_id = ${qr}`;
    await db()`update public.payments set path = 'gateway', gateway_ref = 'test_' || id where order_id = ${gw}`;
    const { data, error } = await boss.rpc("save_reconciliation", { p_day: DAY_B, p_actual: 25000, p_note: "" });
    expect(error).toBeNull();
    expect(data).toEqual({ recorded: 30000, actual: 25000, difference: -5000 });
  });

  it("expenses reduce net", async () => {
    const before = (await boss.rpc("daily_summary", { p_day: DAY_A })).data;
    expect((await boss.rpc("add_expense", { p_day: DAY_A, p_purpose: "Ice", p_amount: 5000 })).error).toBeNull();
    const after = (await boss.rpc("daily_summary", { p_day: DAY_A })).data;
    expect(after.expenses_total - before.expenses_total).toBe(5000);
    expect(before.net - after.net).toBe(5000);
  });

  it("restock_checklist suggests topping up to the target", async () => {
    const [s] = await db()`select id, qty, target_level from public.supplies order by name limit 1`;
    await db()`update public.supplies set qty = 3, target_level = 10 where id = ${s.id}`;
    try {
      const { data } = await boss.rpc("restock_checklist");
      const row = (data as { id: string; suggested: number }[]).find((r) => r.id === s.id);
      expect(Number(row?.suggested)).toBe(7);
    } finally {
      await db()`update public.supplies set qty = ${s.qty}, target_level = ${s.target_level} where id = ${s.id}`;
    }
  });

  it("cashier cannot read the daily summary", async () => {
    expect((await cashier.rpc("daily_summary", { p_day: DAY_A })).error?.message).toMatch(/permission/i);
  });
});
