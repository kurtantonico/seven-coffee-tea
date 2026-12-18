"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { pinSchema, requireStaff, staffEmail } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

const account = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,23}$/, "Usernames are 3 to 24 letters, numbers, dots or dashes."),
  displayName: z.string().trim().min(2, "Write the person's name."),
  role: z.enum(["admin", "cashier", "barista"]),
  pin: pinSchema,
});

/** Creates a staff login (auth user with the PIN as password) and its profile, through set_staff_profile. */
export async function createStaffAccount(raw: { username: string; displayName: string; role: Role; pin: string }): Promise<string | null> {
  await requireStaff(["admin"]);
  const parsed = account.safeParse(raw);
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Check the details.";
  const { username, displayName, role, pin } = parsed.data;
  const svc = createAdminSupabase();
  const { data: taken } = await svc.from("staff_profiles").select("id").eq("username", username).maybeSingle();
  if (taken) return "That username is taken.";
  const created = await svc.auth.admin.createUser({ email: staffEmail(username), password: pin, email_confirm: true });
  if (created.error || !created.data.user) return created.error?.message.includes("already") ? "That username is taken." : "Could not create the account.";
  const { error } = await (await createServerSupabase()).rpc("set_staff_profile", {
    p_user: created.data.user.id, p_username: username, p_display: displayName, p_role: role, p_active: true,
  });
  if (error) { await svc.auth.admin.deleteUser(created.data.user.id); return error.message; }
  revalidatePath("/staff/admin/staff");
  return null;
}

/** Changes a person's name, role or active flag. Deactivating also blocks their login. */
export async function updateStaff(p: { id: string; username: string; displayName: string; role: Role; active: boolean }): Promise<string | null> {
  await requireStaff(["admin"]);
  const { error } = await (await createServerSupabase()).rpc("set_staff_profile", {
    p_user: p.id, p_username: p.username, p_display: p.displayName, p_role: p.role, p_active: p.active,
  });
  if (error) return error.message;
  // Every staff screen re-checks `active`, so they are blocked at once; the ban also stops the
  // session from refreshing. Reactivating lifts it.
  await createAdminSupabase().auth.admin.updateUserById(p.id, { ban_duration: p.active ? "none" : "876000h" });
  revalidatePath("/staff/admin/staff");
  return null;
}

export async function resetPin(userId: string, pin: string): Promise<string | null> {
  await requireStaff(["admin"]);
  if (!pinSchema.safeParse(pin).success) return "PIN must be exactly 6 digits.";
  const svc = createAdminSupabase();
  const { data: who } = await svc.from("staff_profiles").select("id").eq("id", userId).maybeSingle();
  if (!who) return "Staff account not found.";
  const { error } = await svc.auth.admin.updateUserById(userId, { password: pin });
  return error ? "Could not change the PIN." : null;
}
