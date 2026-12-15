import { afterAll, describe, expect, it } from "vitest";
import { closeDb, db } from "./helpers";

afterAll(closeDb);

describe("schema and seed", () => {
  it("has exactly the four categories", async () => {
    const rows = await db()`select name from public.categories order by sort`;
    expect(rows.map((r) => r.name)).toEqual(["Coffee", "Milk tea", "Refreshers", "Frappe"]);
  });
  it("has the 11 board drinks active, each with exactly one default size", async () => {
    const [{ n }] = await db()`select count(*)::int n from public.products where active and name not like 'TEST %'`;
    expect(n).toBe(11);
    const bad = await db()`select p.name from public.products p
      left join public.product_sizes s on s.product_id = p.id and s.is_default
      group by p.id, p.name having count(s.id) <> 1`;
    expect(bad).toEqual([]);
  });
  it("gives every active drink a photo", async () => {
    const bad = await db()`select name from public.products where active and name not like 'TEST %' and image_path is null`;
    expect(bad).toEqual([]);
  });
  it("gives every size at least one recipe row", async () => {
    const bad = await db()`select s.id from public.product_sizes s
      where not exists (select 1 from public.recipes r where r.product_size_id = s.id)`;
    expect(bad).toEqual([]);
  });
  it("has the bulk settings from the spec", async () => {
    const [s] = await db()`select bulk_lead_hours, min_down_percent from public.settings where id = 1`;
    expect(s).toEqual({ bulk_lead_hours: 2, min_down_percent: 50 });
  });
});
