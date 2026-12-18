"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { uploadMenuImage } from "@/lib/menu-image-server";
import { pesosToCentavos } from "@/lib/money";
import { createServerSupabase } from "@/lib/supabase/server";

export type SettingsState = { error?: string; ok?: boolean };

/** Shop settings (update_settings). A new GCash QR image replaces the old one. */
export async function saveSettings(_: SettingsState, form: FormData): Promise<SettingsState> {
  await requireStaff(["admin"]);
  let fee: number;
  try { fee = pesosToCentavos(String(form.get("delivery_fee") ?? "")); } catch { return { error: "Enter the delivery fee, like 50 or 49.50." }; }
  const p: Record<string, unknown> = {
    delivery_fee: fee,
    service_area: String(form.get("service_area") ?? ""),
    gcash_name: String(form.get("gcash_name") ?? ""),
    idle_minutes: Number(form.get("idle_minutes")),
    delivery_max_km: Number(form.get("delivery_max_km")),
  };
  const qr = form.get("gcash_qr");
  if (qr instanceof File && qr.size > 0) {
    const up = await uploadMenuImage(qr, "shop");
    if ("error" in up) return { error: up.error };
    p.gcash_qr_path = up.path;
  }
  const { error } = await (await createServerSupabase()).rpc("update_settings", { p });
  if (error) return { error: error.message };
  revalidatePath("/staff/admin/settings");
  revalidatePath("/checkout");
  return { ok: true };
}
