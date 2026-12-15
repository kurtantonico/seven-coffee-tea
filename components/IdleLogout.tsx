"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/** Logs staff out after `minutes` with no taps or key presses (5.2.3). */
export function IdleLogout({ minutes }: { minutes: number }) {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const logout = async () => {
      await createBrowserSupabase().auth.signOut();
      router.replace("/staff/login?error=idle");
      router.refresh();
    };
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(logout, minutes * 60_000);
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [minutes, router]);
  return null;
}
