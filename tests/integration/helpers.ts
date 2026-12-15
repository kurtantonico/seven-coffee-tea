import { config } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import postgres from "postgres";
import type { Role } from "@/lib/types";
import { isWithinShopHours, manilaDay } from "@/lib/rules";

config({ path: ".env.local", quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secret = process.env.SUPABASE_SECRET_KEY!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

export const TEST_PIN = "246810";

export function admin(): SupabaseClient {
  return createClient(url, secret, opts);
}

export function anon(): SupabaseClient {
  return createClient(url, publishable, opts);
}

let _sql: ReturnType<typeof postgres> | null = null;
/** Direct SQL for test setup/teardown only. */
export function db() {
  _sql ??= postgres(process.env.DATABASE_URL!, { ssl: "require", max: 2, onnotice: () => {} });
  return _sql;
}

/** Signs in as test-<role>, creating the auth user + staff profile if needed. */
export async function signInAs(role: Role): Promise<SupabaseClient> {
  const username = `test-${role}`;
  const email = `${username}@staff.local`;
  const svc = admin();
  const created = await svc.auth.admin.createUser({ email, password: TEST_PIN, email_confirm: true });
  let userId = created.data.user?.id;
  if (!userId) {
    const [row] = await db()`select id from auth.users where email = ${email}`;
    userId = row.id;
  }
  await db()`insert into public.staff_profiles (id, username, display_name, role, active)
             values (${userId!}, ${username}, ${"Test " + role}, ${role}, true)
             on conflict (id) do update set role = excluded.role, active = true`;
  const client = anon();
  const { error } = await client.auth.signInWithPassword({ email, password: TEST_PIN });
  if (error) throw error;
  return client;
}

/** Test-data cleanup: the only delete in the project, for orders named "TEST …". */
export async function cleanupTestOrders() {
  const sql = db();
  await sql.begin(async (tx) => {
    const ids = (await tx`select id from public.orders where customer_name like 'TEST %'`).map((r) => r.id);
    if (ids.length === 0) return;
    await tx`delete from public.audit_log where row_id in ${tx(ids)} or (table_name in ('payments','stock_movements','order_items') and (new->>'order_id')::uuid in ${tx(ids)})`;
    await tx`update public.supplies s set qty = s.qty - m.total
             from (select supply_id, sum(delta) total from public.stock_movements
                   where order_id in ${tx(ids)} group by supply_id) m
             where s.id = m.supply_id`;
    await tx`delete from public.stock_movements where order_id in ${tx(ids)}`;
    await tx`delete from public.payments where order_id in ${tx(ids)}`;
    await tx`delete from public.order_item_addons where order_item_id in (select id from public.order_items where order_id in ${tx(ids)})`;
    await tx`delete from public.order_items where order_id in ${tx(ids)}`;
    await tx`delete from public.orders where id in ${tx(ids)}`;
  });
}

export async function closeDb() {
  await _sql?.end();
  _sql = null;
}

/** A pickup time inside shop hours at least a day ahead: 10:00 Manila on the next open day. */
export function nextOpenSlot(): string {
  for (let k = 1; k <= 7; k++) {
    const day = manilaDay(new Date(Date.now() + k * 86400_000));
    const slot = new Date(`${day}T10:00:00+08:00`);
    if (isWithinShopHours(slot)) return slot.toISOString();
  }
  throw new Error("no open day found");
}
