"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

/** Saves changed recipe cells (set_recipe; 0 removes the ingredient). Stops at the first error. */
export async function saveRecipe(cells: { sizeId: string; supplyId: string; amount: number }[]): Promise<string | null> {
  await requireStaff(["admin"]);
  const supabase = await createServerSupabase();
  for (const c of cells) {
    if (!Number.isFinite(c.amount) || c.amount < 0) return "Amounts must be 0 or more.";
    const { error } = await supabase.rpc("set_recipe", { p_size: c.sizeId, p_supply: c.supplyId, p_amount: c.amount });
    if (error) return error.message;
  }
  revalidatePath("/staff/admin/recipes");
  return null;
}
