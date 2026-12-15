"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/staff";
import { createServerSupabase } from "@/lib/supabase/server";

export type ProfileState = { error?: string; saved?: boolean };

export async function saveProfile(_prev: ProfileState, form: FormData): Promise<ProfileState> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.rpc("save_my_profile", {
    p_name: String(form.get("name") ?? ""), p_phone: String(form.get("phone") ?? ""), p_address: String(form.get("address") ?? ""),
  });
  if (error) return { error: error.message };
  const next = form.get("next");
  if (next) redirect(safeNext(String(next)));
  return { saved: true };
}
