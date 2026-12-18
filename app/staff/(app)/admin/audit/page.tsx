import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { manilaDay } from "@/lib/rules";
import { createServerSupabase } from "@/lib/supabase/server";
import { PageTitle } from "@/components/staff/PageTitle";
import { AuditFilters } from "./AuditFilters";

export const metadata = { title: "Audit log · Seven Coffee & Tea" };
const PAGE = 50;
const WHEN = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" });
const SKIP = new Set(["updated_at", "created_at", "id"]);
const TABLE: Record<string, string> = {
  orders: "Order", payments: "Payment", stock_movements: "Stock", product_sizes: "Price", addons: "Add-on", products: "Drink",
  recipes: "Recipe", addon_recipes: "Add-on recipe", supplies: "Supply", expenses: "Expense", staff_profiles: "Staff",
  gcash_reconciliations: "GCash check", settings: "Settings",
};
const TONE: Record<string, string> = { insert: "bg-mint", update: "bg-sky", delete: "bg-blush" };

function changes(old: Record<string, unknown> | null, nu: Record<string, unknown> | null): string {
  if (!old || !nu) {
    const row = nu ?? old ?? {};
    return ["code", "name", "username", "purpose", "status", "reason", "amount", "price", "delta"]
      .filter((k) => row[k] != null).slice(0, 3).map((k) => `${k}: ${String(row[k])}`).join(" · ");
  }
  return Object.keys(nu).filter((k) => !SKIP.has(k) && JSON.stringify(old[k]) !== JSON.stringify(nu[k]))
    .slice(0, 4).map((k) => `${k}: ${String(old[k] ?? "—")} → ${String(nu[k] ?? "—")}`).join(" · ");
}

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; who?: string; page?: string }> }) {
  await requireStaff(["admin"]);
  const sp = await searchParams;
  const ok = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined);
  const today = manilaDay(new Date());
  const from = ok(sp.from) ?? today, to = ok(sp.to) ?? today;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createServerSupabase();
  let q = supabase.from("audit_log").select("id, at, actor_label, table_name, action, old, new", { count: "exact" })
    .gte("at", `${from}T00:00:00+08:00`).lt("at", `${to}T23:59:59.999+08:00`)
    .order("at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (sp.who) q = q.eq("actor_label", sp.who);
  const [{ data, count }, { data: staff }] = await Promise.all([q, supabase.from("staff_profiles").select("username").order("username")]);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const link = (p: number) => `?${new URLSearchParams({ from, to, ...(sp.who ? { who: sp.who } : {}), page: String(p) })}`;

  return (
    <div className="section-in">
      <PageTitle title="Audit log" sub={`${count ?? 0} changes · who changed what, and when`} />
      <AuditFilters from={from} to={to} who={sp.who ?? ""} people={["customer", "system", ...(staff ?? []).map((s) => s.username)]} />
      <ul className="mt-4 flex flex-col gap-2">
        {(data ?? []).map((r, i) => (
          <li key={r.id} className="tile-in flex flex-col gap-1 rounded-[20px] bg-card px-4 py-3 sm:flex-row sm:items-center sm:gap-4" style={{ "--d": `${Math.min(i, 15) * 20}ms` } as React.CSSProperties}>
            <span className="w-44 shrink-0 text-xs text-muted">{WHEN.format(new Date(r.at))}</span>
            <span className="w-28 shrink-0 truncate font-semibold">{r.actor_label}</span>
            <span className="flex shrink-0 items-center gap-1.5">
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TONE[r.action] ?? "bg-surface"}`}>{r.action}</span>
              <span className="text-sm">{TABLE[r.table_name] ?? r.table_name}</span>
            </span>
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{changes(r.old, r.new)}</span>
          </li>
        ))}
        {(data ?? []).length === 0 && <li className="py-12 text-center text-sm text-muted">No changes in this range.</li>}
      </ul>
      {pages > 1 && (
        <nav className="mt-5 flex items-center justify-center gap-2" aria-label="Pages">
          {page > 1 && <Link href={link(page - 1)} className="btn-ghost min-h-11">Newer</Link>}
          <span className="px-3 text-sm text-muted">Page {page} of {pages}</span>
          {page < pages && <Link href={link(page + 1)} className="btn-ghost min-h-11">Older</Link>}
        </nav>
      )}
    </div>
  );
}
