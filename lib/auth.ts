import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "./supabase/server";
import { roleHome } from "./staff";
import type { Role } from "./types";

export { pinSchema, roleHome, staffEmail } from "./staff";

export type StaffSession = { userId: string; username: string; displayName: string; role: Role };

/** Returns the logged-in staff member, or redirects. The admin passes any check. */
export async function requireStaff(allowed: Role[]): Promise<StaffSession> {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("staff_profiles").select("username, display_name, role, active").eq("id", user.id).maybeSingle();
  if (!profile) redirect("/"); // a customer account: staff screens are not for them
  if (!profile.active) redirect("/login?error=inactive");
  const role = profile.role as Role;
  if (role !== "admin" && !allowed.includes(role)) redirect(roleHome(role));
  return { userId: user.id, username: profile.username, displayName: profile.display_name, role };
}
