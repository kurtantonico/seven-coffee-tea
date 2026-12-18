import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { PrintButton } from "./PrintButton";
import { Empty, PageTitle } from "@/components/staff/PageTitle";
import { CheckIcon } from "@/components/icons";

export const metadata = { title: "Restock · Seven Coffee & Tea" };
const fmt = (n: number) => Number(n).toLocaleString("en-PH", { maximumFractionDigits: 2 });

export default async function RestockPage() {
  await requireStaff(["admin"]);
  const { data } = await (await createServerSupabase()).rpc("restock_checklist");
  const rows = (data ?? []) as { id: string; name: string; unit: string; qty: number; suggested: number }[];
  const day = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "long" }).format(new Date());
  return (
    <div className="section-in">
      <PageTitle title="Restock" sub={`Everything below its target, with how much to buy · ${day}`}>
        {rows.length > 0 && <PrintButton />}
      </PageTitle>
      {rows.length === 0 ? <Empty icon={<CheckIcon className="h-9 w-9" />} title="Fully stocked" text="Every supply is at or above its target." /> : (
        <ul className="overflow-hidden rounded-[28px] bg-card">
          {rows.map((r, i) => (
            <li key={r.id} className="tile-in flex items-center gap-4 border-b border-ink/5 px-5 py-4 last:border-0" style={{ "--d": `${Math.min(i, 14) * 30}ms` } as React.CSSProperties}>
              <span aria-hidden className="h-6 w-6 shrink-0 rounded-lg border-2 border-ink/30" />
              <span className="min-w-0 flex-1"><b>{r.name}</b><span className="block text-sm text-muted">On hand {fmt(r.qty)} {r.unit}</span></span>
              <span className="rounded-full bg-peach px-3 py-1 font-bold tabular-nums">Buy {fmt(r.suggested)} {r.unit}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
