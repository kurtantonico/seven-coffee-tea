import type { SupabaseClient } from "@supabase/supabase-js";
import { roleHome } from "./staff";
import type { Role } from "./types";

type Facts = { staff: { role: string; active: boolean } | null; profile: { phone: string | null; address: string | null } | null };

/** Staff go to their screens; customers are asked for mobile + address once, then go on. */
export function destinationAfterSignIn({ staff, profile }: Facts, next: string): string {
  if (staff) return staff.active ? roleHome(staff.role as Role) : "/login?error=inactive";
  if (!profile?.phone || !profile?.address) return `/account?welcome=1&next=${encodeURIComponent(next)}`;
  return next;
}

/**
 * Shared by the email-confirm screen (in the browser) and the sign-in callback (on the server).
 * The first time, saves only the person's name into their customer profile.
 */
export async function finishSignIn(supabase: SupabaseClient, user: { id: string; email?: string; user_metadata?: Record<string, unknown> }, next: string) {
  const [{ data: staff }, { data: profile }] = await Promise.all([
    supabase.from("staff_profiles").select("role, active").eq("id", user.id).maybeSingle(),
    supabase.from("customer_profiles").select("phone, address").eq("id", user.id).maybeSingle(),
  ]);
  if (!staff && !profile) {
    const meta = user.user_metadata ?? {};
    const name = String(meta.full_name || meta.name || user.email?.split("@")[0] || "Customer");
    await supabase.rpc("save_my_profile", { p_name: name, p_phone: "", p_address: "" });
  }
  return destinationAfterSignIn({ staff, profile }, next);
}
