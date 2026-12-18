"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { ChevronRightIcon, SearchIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { STATUS_LABEL, StatusBadge } from "@/components/StatusBadge";
import { ConfirmButton } from "@/components/staff/ConfirmButton";
import { OrderItems } from "@/components/staff/OrderItems";
import { Empty, PageTitle } from "@/components/staff/PageTitle";
import type { StaffOrder } from "@/lib/staff-orders";
import type { OrderStatus } from "@/lib/types";
import { cancelOrder } from "./actions";

const WHEN = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const CANCELLABLE: OrderStatus[] = ["awaiting_payment", "awaiting_verification", "received"];

/** Every order, newest first: search by code, filter by status, open one to see it or cancel it. */
export function OrdersAdminClient({ orders, q, status, statuses }: { orders: StaffOrder[]; q: string; status?: OrderStatus; statuses: OrderStatus[] }) {
  const router = useRouter();
  const path = usePathname();
  const [text, setText] = useState(q);
  const [open, setOpen] = useState<StaffOrder | null>(null);
  const url = (nq: string, ns?: string) => {
    const p = new URLSearchParams();
    if (nq.trim()) p.set("q", nq.trim());
    if (ns) p.set("status", ns);
    return `${path}${p.size ? `?${p}` : ""}`;
  };
  useEffect(() => {
    if (text === q) return;
    const t = setTimeout(() => router.replace(url(text, status)), 300);
    return () => clearTimeout(t);
  });
  const current = open ? orders.find((o) => o.id === open.id) ?? open : null;

  return (
    <div className="section-in">
      <PageTitle title="Orders" sub="Search by code. Only orders that have not started can be cancelled." />
      <label className="relative mb-3 block">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="S7-1218-004" aria-label="Search by order code" className="field pl-12" />
      </label>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {[undefined, ...statuses].map((s) => (
          <button key={s ?? "all"} onClick={() => router.replace(url(text, s))} aria-pressed={status === s}
            className={`chip press whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${status === s ? "bg-ink text-mist" : "bg-card"}`}>
            {s ? STATUS_LABEL[s] : "All"}
          </button>
        ))}
      </div>
      {orders.length === 0 && <Empty icon={<SearchIcon className="h-9 w-9" />} title="No orders found" text="Try part of the code, like 1218." tone="bg-lavender" />}
      <ul key={`${q}-${status}`} className="flex flex-col gap-2">
        {orders.map((o, i) => (
          <li key={o.id} className="tile-in" style={{ "--d": `${Math.min(i, 12) * 25}ms` } as React.CSSProperties}>
            <button onClick={() => setOpen(o)} className="row-press press flex w-full items-center gap-3 rounded-[22px] bg-card p-4 text-left">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{o.code} <span className="font-normal text-muted">· {o.customer || "Walk-in"}</span></p>
                <p className="truncate text-sm text-muted">{WHEN.format(new Date(o.createdAt))} · {o.channel === "walk_in" ? "Counter" : "Online"} · {o.fulfilment}</p>
              </div>
              <StatusBadge status={o.status} />
              <Peso value={o.total} className="hidden w-24 text-right font-semibold sm:block" />
              <ChevronRightIcon className="h-5 w-5 text-muted" />
            </button>
          </li>
        ))}
      </ul>

      {current && (
        <BottomSheet title={current.code} onClose={() => setOpen(null)}
          footer={CANCELLABLE.includes(current.status) ? (close) => (
            <ConfirmButton label="Cancel order" className="btn-danger w-full" danger title={`Cancel ${current.code}?`}
              message="The customer sees the reason on their tracking page. Stock taken for this order goes back."
              reason="Reason" minReason={5} confirmLabel="Cancel order" done={`${current.code} cancelled`}
              action={async (r) => { const err = await cancelOrder(current.id, r); if (!err) close(); return err; }} />
          ) : undefined}>
          <div className="flex flex-col gap-4 px-5 pb-5">
            <div className="flex items-center justify-between"><StatusBadge status={current.status} /><span className="text-sm text-muted">{WHEN.format(new Date(current.createdAt))}</span></div>
            <div className="rounded-2xl bg-card p-4"><OrderItems items={current.items} /></div>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-muted">Customer</dt><dd className="text-right">{current.customer || "Walk-in"} {current.phone}</dd>
              <dt className="text-muted">Type</dt><dd className="text-right capitalize">{current.fulfilment}{current.address ? ` · ${current.address}` : ""}</dd>
              {current.pickupAt && <><dt className="text-muted">Due</dt><dd className="text-right">{WHEN.format(new Date(current.pickupAt))}</dd></>}
              <dt className="text-muted">Total</dt><dd className="text-right font-semibold"><Peso value={current.total} /></dd>
              <dt className="text-muted">Paid</dt><dd className="text-right"><Peso value={current.paid} /></dd>
              {current.cancelReason && <><dt className="text-muted">Cancelled because</dt><dd className="text-right">{current.cancelReason}</dd></>}
            </dl>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
