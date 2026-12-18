import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { ProfileArt } from "@/components/ProfileArt";
import { ArrowLeftIcon, ReceiptIcon } from "@/components/icons";
import { getCustomer } from "@/lib/customer";
import { roleHome, safeNext } from "@/lib/staff";
import type { Role } from "@/lib/types";
import { createServerSupabase } from "@/lib/supabase/server";
import { signOut } from "../login/actions";
import { ProfileForm } from "./ProfileForm";

export const metadata = { title: "Account · Seven Coffee & Tea" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ welcome?: string; next?: string }> }) {
  const { welcome, next } = await searchParams;
  const me = await getCustomer();
  if (!me) {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/login?next=/account");
    const { data: role } = await supabase.rpc("current_role_name");
    redirect(role ? roleHome(role as Role) : "/login"); // staff accounts land on their own screens
  }
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 pb-32 pt-5">
        <div className="flex items-center gap-3">
          <Link href="/" aria-label="Back to menu" className="press flex h-11 w-11 items-center justify-center rounded-full bg-card"><ArrowLeftIcon /></Link>
          <h1 className="text-3xl">{welcome ? "Almost done" : "Account"}</h1>
        </div>
        <ProfileArt>
          <div className="flex items-center gap-3">
            <span aria-hidden className="display flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-mist text-2xl text-pine">{(me.fullName || "?")[0].toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{me.fullName || "Your name"}</p>
              {me.email && <p className="truncate text-sm text-mist/70">{me.email}</p>}
            </div>
          </div>
        </ProfileArt>
        {welcome && <p className="rounded-2xl bg-peach p-3 text-sm text-ink">Add your mobile number and delivery address once, and checkout will fill them in for you.</p>}
        <ProfileForm name={me.fullName} phone={me.phone} address={me.address} next={welcome ? safeNext(next) : undefined} />
        <Link href="/orders" className="card flex items-center gap-3"><span className="text-brand"><ReceiptIcon /></span><span className="flex-1 font-medium">Your orders</span></Link>
        <form action={signOut}><button className="btn-ghost w-full">Sign out</button></form>
      </main>
      <BottomNav />
    </>
  );
}
