import { requireStaff } from "@/lib/auth";
import { ordersIn } from "@/lib/staff-orders";
import { createServerSupabase } from "@/lib/supabase/server";
import { QueueClient } from "./QueueClient";

export const metadata = { title: "Queue · Seven Coffee & Tea" };

export default async function QueuePage() {
  await requireStaff(["barista", "cashier"]);
  const supabase = await createServerSupabase();
  const [orders, { data: supplies }] = await Promise.all([
    ordersIn(supabase, ["received", "preparing"]),
    supabase.from("supplies").select("name, qty, low_level, unit").order("name"),
  ]);
  const low = (supplies ?? []).filter((s) => Number(s.qty) <= Number(s.low_level))
    .map((s) => ({ name: s.name, qty: Number(s.qty), unit: s.unit }));
  return <QueueClient orders={orders} low={low} />;
}
