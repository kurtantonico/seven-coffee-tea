"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { finishSignIn } from "@/lib/after-sign-in";
import { safeNext } from "@/lib/staff";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Exchanges the link's code straight with Supabase from the phone (no stop at our server),
 * then goes on. Opened in another browser or the mail app, the code can't be used here, but
 * Supabase has already confirmed the email: say so and let them sign in.
 */
export function ConfirmClient({ waiting }: { waiting: React.ReactNode }) {
  const params = useSearchParams();
  const router = useRouter();
  useEffect(() => {
    const code = params.get("code");
    const next = safeNext(params.get("next"));
    if (params.get("error")) { router.replace("/login?error=confirm"); return; }
    if (!code) { router.replace("/login?confirmed=1"); return; }
    const supabase = createBrowserSupabase();
    (async () => {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error || !data.user) { router.replace("/login?confirmed=1"); return; }
      router.replace(await finishSignIn(supabase, data.user, next));
      router.refresh();
    })();
  }, [params, router]);
  return <>{waiting}</>;
}
