import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { admin, anon, closeDb, db, signInAs, TEST_DRINK, TEST_PIN, showTestDrink, hideTestDrink } from "./helpers";

let cashier: SupabaseClient;
let boss: SupabaseClient;
let productId: string;
let regularId: string;

beforeAll(async () => {
  await showTestDrink();
  cashier = await signInAs("cashier");
  boss = await signInAs("admin");
  const [r] = await db()`select p.id pid, s.id sid from public.products p join public.product_sizes s on s.product_id = p.id
                         where p.name = ${TEST_DRINK} and s.name = 'Regular'`;
  productId = r.pid;
  regularId = r.sid;
});

afterAll(async () => {
  await db()`update public.product_sizes set price = 12000 where id = ${regularId}`;
  await hideTestDrink();
  await closeDb();
});

function productPayload(price: number) {
  return {
    id: productId, name: TEST_DRINK, description: "Test fixture", active: true,
    category_id: null, sizes: [{ id: regularId, name: "Regular", price, is_default: true }],
  };
}

describe("admin management", () => {
  it("cashier cannot upsert_product", async () => {
    const { error } = await cashier.rpc("upsert_product", { p: productPayload(13000) });
    expect(error?.message).toMatch(/permission/i);
  });

  it("admin price change is audited and shows on the menu", async () => {
    const { error } = await boss.rpc("upsert_product", { p: productPayload(13000) });
    expect(error).toBeNull();
    const [a] = await db()`select old->>'price' old_price, new->>'price' new_price from public.audit_log
                           where table_name = 'product_sizes' and row_id = ${regularId} order by at desc limit 1`;
    expect(a).toEqual({ old_price: "12000", new_price: "13000" });
    const { data } = await anon().from("product_sizes").select("price").eq("id", regularId).single();
    expect(data?.price).toBe(13000);
    await boss.rpc("upsert_product", { p: productPayload(12000) });
  });

  it("set_recipe adds, changes and removes an ingredient", async () => {
    const [sup] = await db()`select id from public.supplies where name not in ('Coffee beans', '16 oz cups', '22 oz cups') order by name limit 1`;
    const amount = async () => (await db()`select amount from public.recipes where product_size_id = ${regularId} and supply_id = ${sup.id}`)[0]?.amount;
    expect((await boss.rpc("set_recipe", { p_size: regularId, p_supply: sup.id, p_amount: 5 })).error).toBeNull();
    expect(Number(await amount())).toBe(5);
    await boss.rpc("set_recipe", { p_size: regularId, p_supply: sup.id, p_amount: 7.5 });
    expect(Number(await amount())).toBe(7.5);
    await boss.rpc("set_recipe", { p_size: regularId, p_supply: sup.id, p_amount: 0 });
    expect(await amount()).toBeUndefined();
  });

  it("deactivated staff lose their role", async () => {
    const email = "test-temp@staff.local";
    const svc = admin();
    const created = await svc.auth.admin.createUser({ email, password: TEST_PIN, email_confirm: true });
    let id = created.data.user?.id;
    if (!id) [{ id }] = await db()`select id from auth.users where email = ${email}`;
    expect((await boss.rpc("set_staff_profile", { p_user: id, p_username: "test-temp", p_display: "Test temp", p_role: "barista", p_active: true })).error).toBeNull();
    const temp = anon();
    await temp.auth.signInWithPassword({ email, password: TEST_PIN });
    expect((await temp.rpc("current_role_name")).data).toBe("barista");
    await boss.rpc("set_staff_profile", { p_user: id, p_username: "test-temp", p_display: "Test temp", p_role: "barista", p_active: false });
    expect((await temp.rpc("current_role_name")).data).toBeNull();
  });

  it("cashier cannot change settings; admin can", async () => {
    expect((await cashier.rpc("update_settings", { p: { delivery_fee: 1 } })).error?.message).toMatch(/permission/i);
    const [before] = await db()`select delivery_fee from public.settings where id = 1`;
    expect((await boss.rpc("update_settings", { p: { delivery_fee: before.delivery_fee + 100 } })).error).toBeNull();
    const [after] = await db()`select delivery_fee from public.settings where id = 1`;
    expect(after.delivery_fee).toBe(before.delivery_fee + 100);
    await boss.rpc("update_settings", { p: { delivery_fee: before.delivery_fee } });
  });
});
