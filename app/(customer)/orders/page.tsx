import { getCustomer } from "@/lib/customer";
import { createServerSupabase } from "@/lib/supabase/server";
import { OrdersClient, type OrderSummary } from "./OrdersClient";

export const metadata = { title: "Your orders · Seven Coffee & Tea" };

/** Order history: ongoing orders on top (tap to follow), finished ones below. */
export default async function OrdersPage() {
  const me = await getCustomer();
  let mine: OrderSummary[] = [];
  if (me) {
    const supabase = await createServerSupabase();
    const { data } = await supabase.rpc("my_orders");
    mine = (data ?? []) as OrderSummary[];
  }
  return <OrdersClient mine={mine} signedIn={!!me} />;
}
