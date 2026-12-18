import { requireStaff } from "@/lib/auth";
import { manilaDay } from "@/lib/rules";
import { createServerSupabase } from "@/lib/supabase/server";
import { ReportsClient, type Summary } from "./ReportsClient";

export const metadata = { title: "Reports · Seven Coffee & Tea" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  await requireStaff(["admin"]);
  const raw = (await searchParams).day;
  const today = manilaDay(new Date());
  const day = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && raw <= today ? raw : today;
  const supabase = await createServerSupabase();
  const [summary, expenses, recon] = await Promise.all([
    supabase.rpc("daily_summary", { p_day: day }),
    supabase.from("expenses").select("id, purpose, amount, created_at").eq("spent_on", day).order("created_at"),
    supabase.from("gcash_reconciliations").select("recorded, actual, difference, note").eq("day", day).maybeSingle(),
  ]);
  return (
    <ReportsClient key={day} day={day} today={today} summary={summary.data as Summary}
      expenses={expenses.data ?? []} recon={recon.data ?? null} />
  );
}
