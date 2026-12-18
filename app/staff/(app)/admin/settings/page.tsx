import { requireStaff } from "@/lib/auth";
import { publicImageUrl } from "@/lib/menu";
import { createServerSupabase } from "@/lib/supabase/server";
import { SettingsForm } from "./SettingsForm";

export const metadata = { title: "Settings · Seven Coffee & Tea" };

export default async function SettingsPage() {
  await requireStaff(["admin"]);
  const { data: s } = await (await createServerSupabase()).from("settings").select("*").eq("id", 1).single();
  return (
    <SettingsForm deliveryFee={s.delivery_fee} serviceArea={s.service_area} gcashName={s.gcash_name}
      idleMinutes={s.idle_minutes} qrUrl={publicImageUrl(s.gcash_qr_path)} maxKm={Number(s.delivery_max_km)} bulkLead={s.bulk_lead_hours} minDown={s.min_down_percent} />
  );
}
