import { requireStaff } from "@/lib/auth";
import { publicImageUrl } from "@/lib/menu";
import { createServerSupabase } from "@/lib/supabase/server";
import { MenuAdminClient, type AdminProduct } from "./MenuAdminClient";

export const metadata = { title: "Menu · Seven Coffee & Tea" };

export default async function MenuAdminPage() {
  await requireStaff(["admin"]);
  const supabase = await createServerSupabase();
  const [cats, prods, addons, links] = await Promise.all([
    supabase.from("categories").select("id, name").order("sort"),
    supabase.from("products").select("id, category_id, name, description, image_path, active, sort, product_sizes(id, name, price, is_default)")
      .not("name", "like", "TEST %").order("sort"),
    supabase.from("addons").select("id, name, price, active").order("name"),
    supabase.from("product_addons").select("product_id, addon_id"),
  ]);
  const products: AdminProduct[] = (prods.data ?? []).map((p) => ({
    id: p.id, categoryId: p.category_id, name: p.name, description: p.description, active: p.active,
    imageUrl: publicImageUrl(p.image_path),
    addonIds: (links.data ?? []).filter((l) => l.product_id === p.id).map((l) => l.addon_id),
    sizes: [...p.product_sizes].sort((a, b) => a.price - b.price).map((s) => ({ id: s.id, name: s.name, price: s.price, isDefault: s.is_default })),
  }));
  return <MenuAdminClient categories={cats.data ?? []} products={products} addons={addons.data ?? []} />;
}
