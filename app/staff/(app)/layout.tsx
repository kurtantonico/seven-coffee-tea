import { IdleLogout } from "@/components/IdleLogout";
import { StaffNav } from "@/components/StaffNav";
import { ToastProvider } from "@/components/staff/Toast";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { signOut } from "@/app/login/actions";

const ROLE_TONE = { admin: "bg-lavender", cashier: "bg-peach", barista: "bg-mint" } as const;

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaff(["barista", "cashier"]);
  const supabase = await createServerSupabase();
  const { data: settings } = await supabase.from("settings").select("idle_minutes").eq("id", 1).single();
  return (
    <ToastProvider>
      <div className="flex min-h-full flex-1 flex-col bg-mist">
        <header className="sticky top-0 z-30 bg-mist/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pb-2 pt-4">
            <span aria-hidden className={`display flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg ${ROLE_TONE[me.role]}`}>
              {me.displayName.trim()[0]?.toUpperCase() ?? "7"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">Seven Coffee &amp; Tea</p>
              <p className="truncate font-semibold">Hi, {me.displayName.split(" ")[0]} <span className="ml-1 rounded-full bg-card px-2 py-0.5 text-xs font-medium capitalize text-muted">{me.role}</span></p>
            </div>
            <form action={signOut}>
              <button className="btn-ghost min-h-10 px-4 text-sm">Log out</button>
            </form>
          </div>
          <StaffNav role={me.role} />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-4">{children}</main>
        <IdleLogout minutes={settings?.idle_minutes ?? 5} />
      </div>
    </ToastProvider>
  );
}
