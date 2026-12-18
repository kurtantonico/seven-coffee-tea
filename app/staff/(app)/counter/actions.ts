"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

const input = z.object({
  lines: z.array(z.object({
    sizeId: z.string().uuid(), addonIds: z.array(z.string().uuid()), qty: z.number().int().min(1).max(30),
  })).min(1, "Add at least one drink."),
  customerName: z.string().max(60).optional(),
  payment: z.object({ method: z.enum(["cash", "gcash"]), amount: z.number().int().positive() }).nullable(),
});

export type WalkinResult = { code: string; total: number } | { error: string };

/** Saves a walk-in order (create_walkin_order prices it, deducts stock and sends it to the queue). */
export async function saveWalkin(raw: z.input<typeof input>): Promise<WalkinResult> {
  await requireStaff(["cashier"]);
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the order." };
  const { lines, customerName, payment } = parsed.data;
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("create_walkin_order", {
    p: {
      items: lines.map((l) => ({ size_id: l.sizeId, addon_ids: l.addonIds, qty: l.qty })),
      customer_name: customerName?.trim() || "Walk-in",
      payment,
    },
  });
  if (error) return { error: error.message };
  revalidatePath("/staff/queue");
  return { code: data.code, total: data.total };
}
