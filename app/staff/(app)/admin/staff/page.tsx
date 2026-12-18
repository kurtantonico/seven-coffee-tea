import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { StaffClient, type StaffRow } from "./StaffClient";

export const metadata = { title: "Staff · Seven Coffee & Tea" };

export default async function StaffPage() {
  const me = await requireStaff(["admin"]);
  const { data } = await (await createServerSupabase()).from("staff_profiles")
    .select("id, username, display_name, role, active, created_at").order("active", { ascending: false }).order("display_name");
  const rows: StaffRow[] = (data ?? []).map((r) => ({ id: r.id, username: r.username, displayName: r.display_name, role: r.role, active: r.active }));
  return <StaffClient rows={rows} me={me.userId} />;
}
