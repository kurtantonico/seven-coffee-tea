"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronRightIcon, ReceiptIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { STATUS_LABEL, StatusBadge } from "@/components/StatusBadge";
import { readOrderTokens } from "@/lib/order-history";
import { isOngoing } from "@/lib/order-status";
import type { Fulfilment, OrderStatus } from "@/lib/types";

export type OrderSummary = {
  code: string; tracking_token: string; status: OrderStatus; fulfilment: Fulfilment; total: number;
  created_at: string; pickup_at: string | null; items: string | null;
};

const WHEN = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function OrdersClient({ mine, signedIn }: { mine: OrderSummary[]; signedIn: boolean }) {
  const [guest, setGuest] = useState<OrderSummary[] | null>(null);

  useEffect(() => {
    const tokens = readOrderTokens();
    const load: Promise<OrderSummary[]> = tokens.length === 0 ? Promise.resolve([])
      : fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tokens }) })
          .then((r) => (r.ok ? r.json() : []));
    load.then((rows) => setGuest(Array.isArray(rows) ? rows : [])).catch(() => setGuest([]));
  }, []);

  const orders = useMemo(() => {
    const byCode = new Map<string, OrderSummary>();
    for (const o of [...mine, ...(guest ?? [])]) byCode.set(o.code, o);
    return [...byCode.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [mine, guest]);
  const ongoing = orders.filter((o) => isOngoing(o.status));
  const past = orders.filter((o) => !isOngoing(o.status));
  const loading = guest === null && mine.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl">Your orders</h1>

      {loading && <div className="flex animate-pulse flex-col gap-3">{[0, 1, 2].map((i) => <div key={i} className="card h-20" />)}</div>}

      {!loading && orders.length === 0 && (
        <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-card text-brand"><ReceiptIcon className="h-9 w-9" /></span>
          <h2 className="text-3xl">No orders yet</h2>
          <p className="max-w-xs text-sm text-muted">Your orders will show up here, with the ones in progress on top.</p>
          <Link href="/" className="btn-primary w-full max-w-xs">Browse the menu</Link>
          {!signedIn && <Link href="/login?next=/orders" className="text-sm font-semibold text-brand">Sign in to see orders from other phones</Link>}
        </div>
      )}

      {ongoing.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl">In progress</h2>
          <ul className="flex flex-col gap-2">
            {ongoing.map((o) => (
              <li key={o.code}>
                <Link href={`/track/${o.tracking_token}`} className="press card flex items-center gap-3 ring-1 ring-brand/40">
                  <span className="relative flex h-3 w-3 shrink-0"><span className="live-dot absolute inset-0 rounded-full bg-brand" /><span className="relative h-3 w-3 rounded-full bg-brand" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="font-semibold">{o.code}</span><StatusBadge status={o.status} /></div>
                    <p className="truncate text-xs text-muted">{o.items}</p>
                  </div>
                  <ChevronRightIcon className="h-4 w-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl">History</h2>
          <ul className="card divide-y divide-ink/5 p-0">
            {past.map((o) => (
              <li key={o.code} className="flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{o.code} <span className="font-normal text-muted">· {STATUS_LABEL[o.status]}</span></p>
                  <p className="truncate text-xs text-muted">{WHEN.format(new Date(o.created_at))} · {o.items}</p>
                </div>
                <Peso value={o.total} className="text-sm font-medium" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
