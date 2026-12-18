import { NextResponse } from "next/server";
import { finishSignIn } from "@/lib/after-sign-in";
import { safeNext } from "@/lib/staff";
import { createServerSupabase } from "@/lib/supabase/server";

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
  const signup = url.searchParams.get("type") === "signup";
  if (!code) return to(signup ? "/login?error=confirm" : "/login?error=provider");

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  // A confirmation link opened in another browser or the mail app can't finish the sign-in
  // here, but Supabase has already confirmed the email: say so and let them sign in.
  if (error || !data.user) return to(signup ? "/login?confirmed=1" : "/login?error=provider");

  return to(await finishSignIn(supabase, data.user, next));
}
