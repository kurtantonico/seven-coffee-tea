import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicImageUrl } from "./menu";

export type PublicSettings = {
  deliveryFee: number; serviceArea: string; bulkLeadHours: number; minDownPercent: number;
  gcashName: string; gcashQrUrl: string | null; deliveryMaxKm: number;
};

export async function getPublicSettings(): Promise<PublicSettings> {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await db.from("public_settings").select("*").single();
  if (error || !data) throw new Error("Could not load shop settings.");
  return {
    deliveryFee: data.delivery_fee, serviceArea: data.service_area, bulkLeadHours: data.bulk_lead_hours,
    minDownPercent: data.min_down_percent, gcashName: data.gcash_name, gcashQrUrl: publicImageUrl(data.gcash_qr_path),
    deliveryMaxKm: Number(data.delivery_max_km ?? 5),
  };
}
