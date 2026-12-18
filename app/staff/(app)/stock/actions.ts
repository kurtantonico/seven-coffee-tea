"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

/** A stock change with a reason (adjust_stock): a delivery is positive, spoilage or a count fix can be negative. */
export async function adjustStock(supplyId: string, delta: number, reason: string): Promise<string | null> {
  await requireStaff(["admin"]);
  if (!Number.isFinite(delta)) return "Enter a number.";
  const { error } = await (await createServerSupabase()).rpc("adjust_stock", { p_supply: supplyId, p_delta: delta, p_reason: reason });
  if (error) return error.message;
  revalidatePath("/staff/stock");
  return null;
}

/** Creates or edits a supply's name, unit and levels (upsert_supply). */
export async function saveSupply(p: { id?: string; name: string; unit: string; low_level: number; target_level: number }): Promise<string | null> {
  await requireStaff(["admin"]);
  const { error } = await (await createServerSupabase()).rpc("upsert_supply", { p });
  if (error) return error.message;
  revalidatePath("/staff/stock");
  return null;
}
