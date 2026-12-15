"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { pinSchema, roleHome, staffEmail } from "@/lib/staff";
import type { Role } from "@/lib/types";

const loginSchema = z.object({ username: z.string().trim().min(1, "Enter your username."), pin: pinSchema });

export type LoginState = { error?: string };

export async function staffLogin(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ username: form.get("username"), pin: form.get("pin") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: staffEmail(parsed.data.username), password: parsed.data.pin,
  });
  if (error || !data.user) return { error: "Wrong username or PIN." };
  const { data: profile } = await supabase.from("staff_profiles").select("role, active").eq("id", data.user.id).maybeSingle();
  if (!profile?.active) {
    await supabase.auth.signOut();
    return { error: "This account is deactivated. Ask the admin." };
  }
  redirect(roleHome(profile.role as Role));
}

export async function staffLogout() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/staff/login");
}
