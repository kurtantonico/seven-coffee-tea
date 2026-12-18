"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { finishSignIn } from "@/lib/after-sign-in";
import { authErrorMessage, parseEmailCode, signUpOutcome } from "@/lib/auth-messages";
import { siteUrl as site } from "@/lib/site";
import { createServerSupabase } from "@/lib/supabase/server";
import { resolveSignIn, roleHome, safeNext } from "@/lib/staff";
import type { Role } from "@/lib/types";

export type LoginState = { error?: string; notice?: string; email?: string };


/** One form for everyone. The account's role decides where it lands; customers go back to `next`. */
export async function signIn(_prev: LoginState, form: FormData): Promise<LoginState> {
  const target = resolveSignIn(String(form.get("identifier") ?? ""), String(form.get("secret") ?? ""));
  if ("error" in target) return { error: target.error };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email: target.email, password: target.password });
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return { error: "Confirm your email first. Check your inbox and spam folder for the link.", email: target.email };
    }
    return { error: target.kind === "staff" ? "Wrong username or PIN." : "Wrong email or password." };
  }
  const { data: staff } = await supabase.from("staff_profiles").select("role, active").eq("id", data.user.id).maybeSingle();
  if (staff) {
    if (!staff.active) { await supabase.auth.signOut(); return { error: "This account is deactivated. Ask the admin." }; }
    redirect(roleHome(staff.role as Role));
  }
  redirect(safeNext(String(form.get("next") ?? "/")));
}

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters for your password."),
});

export async function signUp(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = signUpSchema.safeParse({ name: form.get("name"), email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.email.endsWith("@staff.local")) return { error: "Use your own email address." };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email, password: parsed.data.password,
    options: { data: { full_name: parsed.data.name }, emailRedirectTo: await confirmUrl() },
  });
  if (error) return { error: authErrorMessage(error.code, error.message) };
  const outcome = signUpOutcome(data.user, !!data.session);
  if (outcome === "exists") return { error: "That email already has an account. Sign in instead." };
  if (outcome === "confirm") return { notice: "sent", email: parsed.data.email };
  await supabase.rpc("save_my_profile", { p_name: parsed.data.name, p_phone: "", p_address: "" });
  redirect("/account?welcome=1");
}

const confirmUrl = async () => `${await site()}/auth/confirm?next=/account`;

/** "Resend email" on the sign-up and sign-in screens. */
export async function resendConfirmation(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.resend({ type: "signup", email: email.data, options: { emailRedirectTo: await confirmUrl() } });
  if (error) return { error: authErrorMessage(error.code, error.message), email: email.data };
  return { notice: "resent", email: email.data };
}

/** The 6-digit code from the confirmation email: confirms and signs in without opening the link. */
export async function verifyEmailCode(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  const code = parseEmailCode(String(form.get("code") ?? ""));
  if (!email.success) return { error: "Enter a valid email address." };
  if (!code) return { error: "Enter the code from the email.", email: email.data };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.verifyOtp({ email: email.data, token: code, type: "email" });
  if (error || !data.user) return { error: authErrorMessage(error?.code, "That code is wrong or has expired. Tap Resend email for a new one."), email: email.data };
  redirect(await finishSignIn(supabase, data.user, safeNext(String(form.get("next") ?? "/account"))));
}

const PROVIDERS = ["google", "facebook", "apple"] as const;

/** Google / Facebook / Apple. We keep only the name; mobile and address are asked once, in the app. */
export async function signInWithProvider(form: FormData) {
  const provider = String(form.get("provider"));
  if (!PROVIDERS.includes(provider as (typeof PROVIDERS)[number])) redirect("/login");
  const next = safeNext(String(form.get("next") ?? "/"));
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: provider as (typeof PROVIDERS)[number],
    options: { redirectTo: `${await site()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect(`/login?error=provider&p=${provider}`);
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}
