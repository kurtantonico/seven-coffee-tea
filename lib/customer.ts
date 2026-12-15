import "server-only";
import { createServerSupabase } from "./supabase/server";

export type CustomerProfile = { id: string; email: string | null; fullName: string; phone: string; address: string };

/** The signed-in customer (never a staff account), or null for guests. */
export async function getCustomer(): Promise<CustomerProfile | null> {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: staff }, { data: p }] = await Promise.all([
    supabase.rpc("current_role_name"),
    supabase.from("customer_profiles").select("full_name, phone, address").eq("id", user.id).maybeSingle(),
  ]);
  if (staff) return null;
  const meta = user.user_metadata ?? {};
  return {
    id: user.id, email: user.email ?? null,
    fullName: p?.full_name || meta.full_name || meta.name || "",
    phone: p?.phone ?? "", address: p?.address ?? "",
  };
}
