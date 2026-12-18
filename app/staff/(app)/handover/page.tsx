import { requireStaff } from "@/lib/auth";
import { ordersIn } from "@/lib/staff-orders";
import { createServerSupabase } from "@/lib/supabase/server";
import { HandoverClient } from "./HandoverClient";

export const metadata = { title: "Hand-over · Seven Coffee & Tea" };

export default async function HandoverPage() {
  await requireStaff(["cashier"]);
  const orders = await ordersIn(await createServerSupabase(), ["ready", "out_for_delivery"]);
  return <HandoverClient orders={orders} />;
}
