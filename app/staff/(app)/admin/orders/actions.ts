"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

/** Admin-only cancel with a reason; stock already taken for the order is put back (cancel_order). */
export async function cancelOrder(orderId: string, reason: string): Promise<string | null> {
  await requireStaff(["admin"]);
  const { error } = await (await createServerSupabase()).rpc("cancel_order", { p_order: orderId, p_reason: reason });
  if (error) return error.message;
  revalidatePath("/staff/admin/orders");
  return null;
}
