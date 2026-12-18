"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";

/** Records the rest of the money at hand-over (record_payment). */
export async function collectBalance(orderId: string, method: "cash" | "gcash", amount: number): Promise<string | null> {
  await requireStaff(["cashier"]);
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("record_payment", { p_order: orderId, p_method: method, p_amount: amount });
  if (error) return error.message;
  revalidatePath("/staff/handover");
  return null;
}

/** Moves an order on (set_order_status checks the role, the current status and the balance). */
export async function advance(orderId: string, from: OrderStatus, to: OrderStatus): Promise<string | null> {
  await requireStaff(["barista", "cashier"]);
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("set_order_status", { p_order: orderId, p_from: from, p_to: to });
  if (error) return error.message;
  revalidatePath("/staff/handover");
  revalidatePath("/staff/queue");
  return null;
}
