import { NextResponse } from "next/server";
import { roleHome, safeNext } from "@/lib/staff";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

/**
 * Return point for Google / Facebook / Apple sign-in and for email confirmation links.
 * Saves only the person's name into their customer profile; mobile and address are asked
 * once on the Account screen so deliveries already have them.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin));
  if (!code) return to("/login?error=provider");

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return to("/login?error=provider");

  const { data: staff } = await supabase.from("staff_profiles").select("role, active").eq("id", data.user.id).maybeSingle();
  if (staff) return to(staff.active ? roleHome(staff.role as Role) : "/login?error=inactive");

  const { data: profile } = await supabase.from("customer_profiles").select("phone, address").eq("id", data.user.id).maybeSingle();
  if (!profile) {
    const meta = data.user.user_metadata ?? {};
    const name = String(meta.full_name || meta.name || data.user.email?.split("@")[0] || "Customer");
    await supabase.rpc("save_my_profile", { p_name: name, p_phone: "", p_address: "" });
  }
  // First time, or nothing saved yet: ask for mobile + address once.
  if (!profile?.phone || !profile?.address) return to(`/account?welcome=1&next=${encodeURIComponent(next)}`);
  return to(next);
}
