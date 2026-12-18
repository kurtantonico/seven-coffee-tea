"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { uploadMenuImage } from "@/lib/menu-image-server";
import { createServerSupabase } from "@/lib/supabase/server";

export type ProductInput = {
  id?: string; category_id: string; name: string; description: string; active: boolean; addon_ids: string[];
  sizes: { id?: string; name: string; price: number; is_default: boolean }[];
};

/** Saves a drink with its sizes (upsert_product). `form` carries the JSON and, optionally, a new photo. */
export async function saveProduct(form: FormData): Promise<string | null> {
  await requireStaff(["admin"]);
  let p: ProductInput & { image_path?: string };
  try { p = JSON.parse(String(form.get("product"))); } catch { return "Check the drink details."; }
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const up = await uploadMenuImage(photo, "drinks");
    if ("error" in up) return up.error;
    p.image_path = up.path;
  }
  const { error } = await (await createServerSupabase()).rpc("upsert_product", { p });
  if (error) return error.message;
  revalidatePath("/staff/admin/menu");
  revalidatePath("/");
  return null;
}

export async function saveAddon(p: { id?: string; name: string; price: number; active: boolean }): Promise<string | null> {
  await requireStaff(["admin"]);
  const { error } = await (await createServerSupabase()).rpc("upsert_addon", { p });
  if (error) return error.message;
  revalidatePath("/staff/admin/menu");
  revalidatePath("/");
  return null;
}
