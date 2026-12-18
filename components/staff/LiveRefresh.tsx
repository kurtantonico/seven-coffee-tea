"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";

/**
 * Re-reads the page when orders or supplies change (Supabase Realtime), so lists stay live
 * without a reload. Bursts of changes are merged into one refresh.
 */
export function LiveRefresh({ tables = ["orders"] }: { tables?: ("orders" | "supplies")[] }) {
  const router = useRouter();
  const key = tables.join();
  useEffect(() => {
    const supabase = createBrowserSupabase();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const bump = () => { clearTimeout(timer); timer = setTimeout(() => router.refresh(), 250); };
    const channel = supabase.channel(`live-${key}-${Math.random().toString(36).slice(2)}`);
    for (const table of key.split(",")) channel.on("postgres_changes", { event: "*", schema: "public", table }, bump);
    channel.subscribe();
    // Fallback for flaky networks: refresh every 30 s while the tab is visible.
    const poll = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 30_000);
    return () => { clearTimeout(timer); clearInterval(poll); supabase.removeChannel(channel); };
  }, [key, router]);
  return null;
}
