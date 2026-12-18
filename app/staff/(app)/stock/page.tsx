import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { StockClient, type SupplyRow } from "./StockClient";

export const metadata = { title: "Stock · Seven Coffee & Tea" };

export default async function StockPage() {
  const me = await requireStaff(["barista", "cashier"]);
  const { data } = await (await createServerSupabase()).from("supplies").select("id, name, unit, qty, low_level, target_level").order("name");
  const supplies: SupplyRow[] = (data ?? []).map((s) => ({
    id: s.id, name: s.name, unit: s.unit, qty: Number(s.qty), low: Number(s.low_level), target: Number(s.target_level),
  }));
  return <StockClient supplies={supplies} canEdit={me.role === "admin"} />;
}
