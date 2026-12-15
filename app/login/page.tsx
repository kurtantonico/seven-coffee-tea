import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { SocialButtons } from "@/components/SocialButtons";
import { roleHome, safeNext } from "@/lib/staff";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in · Seven Coffee & Tea" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string; p?: string }> }) {
  const { error, next: rawNext, p } = await searchParams;
  const next = safeNext(rawNext);
  // Already signed in? The account's role decides where they belong.
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (user && !error) {
    const { data: me } = await supabase.from("staff_profiles").select("role, active").eq("id", user.id).maybeSingle();
    if (me?.active) redirect(roleHome(me.role as Role));
    if (!me) redirect("/account");
  }
  const notice = error === "inactive" ? "This account is deactivated. Ask the admin."
    : error === "idle" ? "You were signed out because the screen was left idle."
    : error === "provider" ? `${p ? p[0].toUpperCase() + p.slice(1) : "That"} sign-in isn't available yet. Use email instead.` : undefined;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-8 pt-5">
      <Link href="/" aria-label="Back to menu"
        className="press flex h-14 w-14 items-center justify-center rounded-full bg-card text-ink">
        <ArrowLeftIcon className="h-6 w-6" />
      </Link>
      <div className="flex flex-1 flex-col justify-center gap-5 py-6">
        <div>
          <span aria-hidden className="display mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blush text-4xl text-mist">7</span>
          <h1 className="text-[44px]">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Save your details so delivery is one tap next time.</p>
        </div>
        <SocialButtons next={next} divider="or" />
        <LoginForm notice={notice} next={next} />
        <p className="text-center text-sm text-muted">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-ink">Create an account</Link></p>
        <p className="text-center text-xs text-muted">Ordering without an account works too — <Link href="/" className="underline">keep browsing</Link>.</p>
      </div>
    </main>
  );
}
