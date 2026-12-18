import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { admin, cleanupTestOrders, closeDb, db, nextOpenSlot, signInAs, TEST_DRINK, showTestDrink, hideTestDrink } from "./helpers";
import { isWithinShopHours } from "@/lib/rules";

let svc: SupabaseClient;
let cashier: SupabaseClient;
let barista: SupabaseClient;
let boss: SupabaseClient;
let americanoReg: string;

async function sizeId(product: string, size = "Regular") {
  const [r] = await db()`select s.id from public.product_sizes s join public.products p on p.id = s.product_id
                         where p.name = ${product} and s.name = ${size}`;
  return r.id as string;
}
async function beans() {
  const [r] = await db()`select qty from public.supplies where name = 'Coffee beans'`;
  return Number(r.qty);
}
async function order(id: string) {
  const [r] = await db()`select * from public.orders where id = ${id}`;
  return r;
}
function onlineOrder(items: { size_id: string; addon_ids?: string[]; qty: number; price?: number }[], extra = {}) {
  return {
    fulfilment: "pickup", pickup_at: nextOpenSlot(), address: null,
    customer_name: "TEST Online", customer_phone: "09171234567",
    items: items.map((i) => ({ addon_ids: [], ...i })), ...extra,
  };
}
async function place(p: object) {
  const { data, error } = await svc.rpc("place_online_order", { p });
  if (error) throw new Error(error.message);
  return data as { order_id: string; code: string; tracking_token: string; total: number; min_down: number };
}

beforeAll(async () => {
  await showTestDrink();
  svc = admin();
  cashier = await signInAs("cashier");
  barista = await signInAs("barista");
  boss = await signInAs("admin");
  americanoReg = await sizeId(TEST_DRINK);
});

afterAll(async () => {
  await hideTestDrink();
  await cleanupTestOrders();
  await closeDb();
});

describe("place_online_order", () => {
  it("place_online_order ignores client prices and rejects qty 0", async () => {
    const o = await place(onlineOrder([{ size_id: americanoReg, qty: 2, price: 1 }]));
    expect(o.total).toBe(24000);
    expect(o.min_down).toBe(12000);
    expect(o.code).toMatch(/^S7-\d{4}-\d{3}$/);
    await expect(place(onlineOrder([{ size_id: americanoReg, qty: 0 }]))).rejects.toThrow("Add at least one drink.");
    await expect(place(onlineOrder([{ size_id: americanoReg, qty: 31 }])))
      .rejects.toThrow("For orders above 30 cups, please message the shop.");
  });

  it("bulk order needs 2h lead", async () => {
    const soon = new Date(Date.now() + 3600_000).toISOString();
    await expect(place(onlineOrder([{ size_id: americanoReg, qty: 10 }], { pickup_at: soon })))
      .rejects.toThrow("Bulk orders must be scheduled at least 2 hours ahead.");
    const ok = await place(onlineOrder([{ size_id: americanoReg, qty: 10 }]));
    expect((await order(ok.order_id)).is_bulk).toBe(true);
  });

  it("adds the delivery fee and requires an address for delivery", async () => {
    await expect(place(onlineOrder([{ size_id: americanoReg, qty: 1 }], { fulfilment: "delivery" })))
      .rejects.toThrow("Enter a delivery address.");
    // Delivery is as soon as possible only, so this depends on the shop being open right now.
    const asap = onlineOrder([{ size_id: americanoReg, qty: 1 }], { fulfilment: "delivery", address: "TEST 1 Street", pickup_at: "", lat: 14.6196, lng: 121.0533, km: 1.7 });
    if (isWithinShopHours(new Date())) {
      expect((await place(asap)).total).toBe(12000 + 5000);
    } else {
      await expect(place(asap)).rejects.toThrow("We're closed right now");
    }
  });
});

describe("walk-in and confirmation", () => {
  it("walk-in order deducts stock", async () => {
    const before = await beans();
    const { data, error } = await cashier.rpc("create_walkin_order", {
      p: { items: [{ size_id: americanoReg, addon_ids: [], qty: 2 }], customer_name: "TEST Walkin",
           payment: { method: "cash", amount: 30000 } },
    });
    expect(error).toBeNull();
    const o = await order(data.order_id);
    expect(o.status).toBe("received");
    expect(o.amount_paid).toBe(24000);
    expect(await beans()).toBe(before - 36);
  });

  it("confirm_order twice deducts stock once", async () => {
    const o = await place(onlineOrder([{ size_id: americanoReg, qty: 1 }]));
    await db()`insert into public.payments (order_id, method, path, amount, status, gateway_ref)
               values (${o.order_id}, 'gcash', 'gateway', ${o.total}, 'pending', ${"cs_test_" + o.order_id})`;
    const before = await beans();
    for (let i = 0; i < 2; i++) {
      const { error } = await svc.rpc("mark_gateway_paid", { p_gateway_ref: "cs_test_" + o.order_id, p_amount: o.total });
      expect(error).toBeNull();
    }
    const after = await order(o.order_id);
    expect(after.status).toBe("received");
    expect(after.amount_paid).toBe(o.total);
    expect(await beans()).toBe(before - 18);
  });
});

describe("QR proof flow", () => {
  it("qr proof flow", async () => {
    const o = await place(onlineOrder([{ size_id: americanoReg, qty: 2 }]));
    const submit = () => svc.rpc("submit_qr_proof", {
      p_token: o.tracking_token, p_amount: 12000, p_reference: "TEST123", p_proof_path: `${o.order_id}/proof.png`,
    });
    expect((await submit()).error).toBeNull();
    expect((await order(o.order_id)).status).toBe("awaiting_verification");
    const [p1] = await db()`select id from public.payments where order_id = ${o.order_id} and status = 'pending'`;

    const noReason = await cashier.rpc("verify_payment", { p_payment: p1.id, p_accept: false, p_reason: "" });
    expect(noReason.error?.message).toBe("Write a reason for rejecting this payment.");
    expect((await cashier.rpc("verify_payment", { p_payment: p1.id, p_accept: false, p_reason: "Amount does not match" })).error).toBeNull();
    expect((await order(o.order_id)).status).toBe("awaiting_payment");

    expect((await submit()).error).toBeNull();
    const [p2] = await db()`select id from public.payments where order_id = ${o.order_id} and status = 'pending'`;
    expect((await cashier.rpc("verify_payment", { p_payment: p2.id, p_accept: true, p_reason: null })).error).toBeNull();
    const after = await order(o.order_id);
    expect(after.status).toBe("received");
    expect(after.amount_paid).toBe(12000);
  });

  it("rejects a proof below the 50% minimum", async () => {
    const o = await place(onlineOrder([{ size_id: americanoReg, qty: 2 }]));
    const { error } = await svc.rpc("submit_qr_proof", {
      p_token: o.tracking_token, p_amount: 11999, p_reference: "TEST1", p_proof_path: "x.png",
    });
    expect(error?.message).toBe("Pay at least ₱120.00.");
  });
});

describe("status changes", () => {
  async function receivedOrder() {
    const { data } = await cashier.rpc("create_walkin_order", {
      p: { items: [{ size_id: americanoReg, addon_ids: [], qty: 1 }], customer_name: "TEST Status",
           payment: { method: "cash", amount: 12000 } },
    });
    return data.order_id as string;
  }

  it("set_order_status rejects a stale from-status", async () => {
    const id = await receivedOrder();
    expect((await barista.rpc("set_order_status", { p_order: id, p_from: "received", p_to: "preparing" })).error).toBeNull();
    const again = await barista.rpc("set_order_status", { p_order: id, p_from: "received", p_to: "preparing" });
    expect(again.error?.message).toBe("Order already moved to preparing");
  });

  it("barista cannot hand over", async () => {
    const id = await receivedOrder();
    await barista.rpc("set_order_status", { p_order: id, p_from: "received", p_to: "preparing" });
    await barista.rpc("set_order_status", { p_order: id, p_from: "preparing", p_to: "ready" });
    const r = await barista.rpc("set_order_status", { p_order: id, p_from: "ready", p_to: "picked_up" });
    expect(r.error?.message).toBe("You do not have permission to do this.");
  });

  it("barista cannot cancel; admin cancel restores stock", async () => {
    const before = await beans();
    const id = await receivedOrder();
    expect(await beans()).toBe(before - 18);
    const denied = await barista.rpc("cancel_order", { p_order: id, p_reason: "Customer left" });
    expect(denied.error?.message).toBe("You do not have permission to do this.");
    const short = await boss.rpc("cancel_order", { p_order: id, p_reason: "no" });
    expect(short.error?.message).toBe("Write a reason (at least 5 characters).");
    expect((await boss.rpc("cancel_order", { p_order: id, p_reason: "Customer left" })).error).toBeNull();
    const o = await order(id);
    expect(o.status).toBe("cancelled");
    expect(o.cancel_reason).toBe("Customer left");
    expect(await beans()).toBe(before);
  });

  it("cannot hand over with balance", async () => {
    const o = await place(onlineOrder([{ size_id: americanoReg, qty: 2 }]));
    await svc.rpc("submit_qr_proof", { p_token: o.tracking_token, p_amount: 12000, p_reference: "TEST9", p_proof_path: "p.png" });
    const [p] = await db()`select id from public.payments where order_id = ${o.order_id} and status = 'pending'`;
    await cashier.rpc("verify_payment", { p_payment: p.id, p_accept: true, p_reason: null });
    await barista.rpc("set_order_status", { p_order: o.order_id, p_from: "received", p_to: "preparing" });
    await barista.rpc("set_order_status", { p_order: o.order_id, p_from: "preparing", p_to: "ready" });
    const blocked = await cashier.rpc("set_order_status", { p_order: o.order_id, p_from: "ready", p_to: "picked_up" });
    expect(blocked.error?.message).toBe("Collect the remaining balance first.");
    expect((await cashier.rpc("record_payment", { p_order: o.order_id, p_method: "cash", p_amount: 50000 })).error).toBeNull();
    expect((await order(o.order_id)).amount_paid).toBe(24000);
    expect((await cashier.rpc("set_order_status", { p_order: o.order_id, p_from: "ready", p_to: "picked_up" })).error).toBeNull();
  });
});
