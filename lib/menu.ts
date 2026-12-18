import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Menu } from "./menu-types";

export function publicImageUrl(path: string | null): string | null {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/menu-images/${path}`;
}

/** The public menu, read with the publishable key (RLS shows only active items). */
export async function getMenu(): Promise<Menu> {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const [cats, prods, addons, links] = await Promise.all([
    db.from("categories").select("id, name").order("sort"),
    db.from("products").select("id, name, description, image_path, category_id, sort, product_sizes(id, name, price, is_default)")
      .eq("active", true).order("sort"),
    db.from("addons").select("id, name, price").eq("active", true).order("price"),
    db.from("product_addons").select("product_id, addon_id"),
  ]);
  if (cats.error || prods.error || addons.error || links.error) throw new Error("Could not load the menu.");
  return {
    categories: cats.data.map((c) => ({
      id: c.id,
      name: c.name,
      products: prods.data.filter((p) => p.category_id === c.id).map((p) => ({
        id: p.id, name: p.name, description: p.description, imageUrl: publicImageUrl(p.image_path), categoryId: p.category_id,
        sizes: [...p.product_sizes].sort((a, b) => a.price - b.price)
          .map((s) => ({ id: s.id, name: s.name, price: s.price, isDefault: s.is_default })),
        addonIds: links.data.filter((l) => l.product_id === p.id).map((l) => l.addon_id),
      })),
    })).filter((c) => c.products.length > 0),
    addons: addons.data,
  };
}
