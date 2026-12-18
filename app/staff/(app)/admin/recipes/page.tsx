import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { RecipesClient } from "./RecipesClient";

export const metadata = { title: "Recipes · Seven Coffee & Tea" };

export default async function RecipesPage() {
  await requireStaff(["admin"]);
  const supabase = await createServerSupabase();
  const [prods, supplies, recipes] = await Promise.all([
    supabase.from("products").select("id, name, active, product_sizes(id, name, price)").not("name", "like", "TEST %").order("sort"),
    supabase.from("supplies").select("id, name, unit").order("name"),
    supabase.from("recipes").select("product_size_id, supply_id, amount"),
  ]);
  const drinks = (prods.data ?? []).map((p) => ({
    id: p.id, name: p.name, active: p.active,
    sizes: [...p.product_sizes].sort((a, b) => a.price - b.price).map((s) => ({ id: s.id, name: s.name })),
  }));
  const amounts: Record<string, number> = {};
  for (const r of recipes.data ?? []) amounts[`${r.product_size_id}:${r.supply_id}`] = Number(r.amount);
  return <RecipesClient drinks={drinks} supplies={supplies.data ?? []} amounts={amounts} />;
}
