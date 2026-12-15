import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { admin, anon, cleanupTestOrders, closeDb, db, hideTestDrink, nextOpenSlot, showTestDrink, signInAs, TEST_DRINK, TEST_PIN } from "./helpers";

const EMAIL = "test-customer@example.com";
let svc: SupabaseClient;
let me: SupabaseClient;      // a signed-in customer
let other: SupabaseClient;   // a second customer
let size: string;

async function customer(email: string) {
  const a = admin();
  const { data: list } = await a.auth.admin.listUsers({ perPage: 1000 });
  let user = list.users.find((u) => u.email === email);
  if (!user) user = (await a.auth.admin.createUser({ email, password: `pw-${TEST_PIN}`, email_confirm: true, user_metadata: { full_name: "TEST Customer" } })).data.user!;
  const c = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email, password: `pw-${TEST_PIN}` });
  if (error) throw error;
  return { client: c, id: user.id };
}
let meId = "";

beforeAll(async () => {
  await showTestDrink();
  svc = admin();
  ({ client: me, id: meId } = await customer(EMAIL));
  ({ client: other } = await customer("test-customer2@example.com"));
  const [r] = await db()`select s.id from public.product_sizes s join public.products p on p.id = s.product_id where p.name = ${TEST_DRINK} and s.name = 'Regular'`;
  size = r.id;
});
afterAll(async () => { await hideTestDrink(); await cleanupTestOrders(); await closeDb(); });

describe("customer accounts", () => {
  it("a customer saves and reads only their own profile", async () => {
    const { error } = await me.rpc("save_my_profile", { p_name: "TEST Customer", p_phone: "09171234567", p_address: "12 Mabini St" });
    expect(error).toBeNull();
    const { data } = await me.from("customer_profiles").select("full_name, phone, address");
    expect(data).toEqual([{ full_name: "TEST Customer", phone: "09171234567", address: "12 Mabini St" }]);
    const { data: theirs } = await other.from("customer_profiles").select("id");
    expect(theirs?.some((r) => r.id === meId)).toBe(false);
  });

  it("rejects a bad mobile number in the profile", async () => {
    const { error } = await me.rpc("save_my_profile", { p_name: "TEST Customer", p_phone: "12345", p_address: "" });
    expect(error?.message).toBe("Enter a mobile number like 09171234567.");
  });

  it("customers cannot read orders, payments or stock", async () => {
    for (const t of ["orders", "payments", "supplies", "staff_profiles"]) {
      const { data } = await me.from(t).select("id").limit(1);
      expect(data ?? []).toEqual([]);
    }
  });

  it("customers cannot call staff functions", async () => {
    const { error } = await me.rpc("create_walkin_order", { p: { items: [{ size_id: size, qty: 1 }] } });
    expect(error?.message).toBe("You do not have permission to do this.");
  });

  it("a linked order shows in that customer's history only", async () => {
    const { data: o, error } = await svc.rpc("place_online_order", { p: {
      fulfilment: "pickup", pickup_at: nextOpenSlot(), customer_name: "TEST Customer", customer_phone: "09171234567",
      items: [{ size_id: size, qty: 1 }] } });
    expect(error).toBeNull();
    expect((await svc.rpc("link_order_to_customer", { p_order: o.order_id, p_customer: meId })).error).toBeNull();
    const { data: mine } = await me.rpc("my_orders");
    expect(mine.map((r: { code: string }) => r.code)).toContain(o.code);
    expect(mine[0]).toHaveProperty("tracking_token");
    const { data: theirs } = await other.rpc("my_orders");
    expect(theirs.map((r: { code: string }) => r.code)).not.toContain(o.code);
  });

  it("guests can look up their own orders by tracking token only", async () => {
    const { data: o } = await svc.rpc("place_online_order", { p: {
      fulfilment: "pickup", pickup_at: nextOpenSlot(), customer_name: "TEST Guest", customer_phone: "09171234567",
      items: [{ size_id: size, qty: 1 }] } });
    const { data } = await svc.rpc("orders_by_tokens", { p_tokens: [o.tracking_token, "not-a-real-token"] });
    expect(data.map((r: { code: string }) => r.code)).toEqual([o.code]);
    const { error } = await anon().rpc("orders_by_tokens", { p_tokens: [o.tracking_token] });
    expect(error).not.toBeNull();
  });

  it("staff accounts are never treated as customers", async () => {
    const cashier = await signInAs("cashier");
    const { error } = await cashier.rpc("save_my_profile", { p_name: "Nope", p_phone: "09171234567", p_address: "" });
    expect(error?.message).toBe("Staff accounts don't have a customer profile.");
  });
});
