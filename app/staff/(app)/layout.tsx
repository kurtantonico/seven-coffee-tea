import { IdleLogout } from "@/components/IdleLogout";
import { StaffNav } from "@/components/StaffNav";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { staffLogout } from "@/app/login/actions";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff(["barista", "cashier"]);
  const supabase = await createServerSupabase();
  const { data: settings } = await supabase.from("settings").select("idle_minutes").eq("id", 1).single();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-ink/5 bg-mist/80 text-ink backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-lime">Seven Coffee &amp; Tea</p>
            <p className="font-semibold">{me.displayName} · <span className="capitalize">{me.role}</span></p>
          </div>
          <form action={staffLogout}>
            <button className="btn min-h-10 border border-ink/15 text-sm">Log out</button>
          </form>
        </div>
        <StaffNav role={me.role} />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</main>
      <IdleLogout minutes={settings?.idle_minutes ?? 5} />
    </div>
  );
}
