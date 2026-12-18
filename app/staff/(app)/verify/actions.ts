"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

/** Accept or reject a GCash QR proof (verify_payment). Returns an error message or null. */
export async function decidePayment(paymentId: string, accept: boolean, reason?: string): Promise<string | null> {
  await requireStaff(["cashier"]);
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("verify_payment", { p_payment: paymentId, p_accept: accept, p_reason: reason ?? "" });
  if (error) return error.message;
  revalidatePath("/staff/verify");
  return null;
}
