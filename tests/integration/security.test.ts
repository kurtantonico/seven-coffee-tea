import { afterAll, describe, expect, it } from "vitest";
import { anon, closeDb, db } from "./helpers";

afterAll(closeDb);

describe("database security checks (Supabase advisor)", () => {
  it("every public function has a fixed search_path", async () => {
    const rows = await db()`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and not coalesce(array_to_string(p.proconfig, ',') like '%search_path%', false)`;
    expect(rows.map((r) => r.proname)).toEqual([]);
  });

  it("the public settings view follows the reader's access rules", async () => {
    const [v] = await db()`select array_to_string(reloptions, ',') o from pg_class where relname = 'public_settings'`;
    expect(v.o ?? "").toContain("security_invoker=true");
  });

  it("anyone can still read the customer-facing settings", async () => {
    const { data, error } = await anon().from("public_settings").select("delivery_fee, gcash_name, delivery_max_km").single();
    expect(error).toBeNull();
    expect(data?.delivery_fee).toBeGreaterThanOrEqual(0);
  });

  it("but not the staff-only settings", async () => {
    const { error } = await anon().from("settings").select("idle_minutes").single();
    expect(error).toBeTruthy();
  });
});
