"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronRightIcon, ClockIcon, HotCupIcon, PinIcon, StoreIcon } from "@/components/icons";
import { Fold } from "@/components/staff/Fold";
import { LiveRefresh } from "@/components/staff/LiveRefresh";
import { OrderItems } from "@/components/staff/OrderItems";
import { PageTitle } from "@/components/staff/PageTitle";
import { useToast } from "@/components/staff/Toast";
import { haptic } from "@/lib/haptics";
import type { StaffOrder } from "@/lib/staff-orders";
import type { OrderStatus } from "@/lib/types";
import { advance } from "../handover/actions";

const TIME = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
const LATER_MS = 60 * 60_000;

/**
 * Barista queue, live: New (received) and Making (preparing), oldest due first. One big
 * button per card. Bulk orders due more than an hour away wait in "Scheduled later".
 */
export function QueueClient({ orders, low }: { orders: StaffOrder[]; low: { name: string; qty: number; unit: string }[] }) {
  const [leaving, setLeaving] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [laterOpen, setLaterOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const toast = useToast();

  // Cards that arrive after the screen opened get a soft green ring and a tap of haptics.
  useEffect(() => {
    const ids = orders.filter((o) => o.status === "received").map((o) => o.id);
    if (seen.current) {
      const arrived = ids.filter((id) => !seen.current!.has(id));
      if (arrived.length) {
        haptic("tap");
        queueMicrotask(() => setFresh(arrived));
      }
    }
    seen.current = new Set([...(seen.current ?? []), ...ids]);
  }, [orders]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);

  const later = orders.filter((o) => o.status === "received" && o.bulk && o.pickupAt && new Date(o.pickupAt).getTime() - now > LATER_MS);
  const isLater = new Set(later.map((o) => o.id));
  const newOrders = orders.filter((o) => o.status === "received" && !isLater.has(o.id));
  const making = orders.filter((o) => o.status === "preparing");

  const move = async (o: StaffOrder, to: OrderStatus) => {
    setBusy(o.id);
    const key = `${o.id}:${o.status}`; // the same order comes back in the next column with a new status
    setLeaving((l) => [...l, key]);
    const err = await advance(o.id, o.status, to);
    setBusy(null);
    if (err) { setLeaving((l) => l.filter((x) => x !== key)); haptic("error"); toast(err, "error"); return; }
    haptic(to === "ready" ? "success" : "tap");
    toast(to === "ready" ? `${o.code} is ready for hand-over` : `Making ${o.code}`);
  };

  const card = (o: StaffOrder, i: number) => {
    const to: OrderStatus = o.status === "received" ? "preparing" : "ready";
    const cups = o.items.reduce((s, x) => s + x.qty, 0);
    const mins = Math.max(0, Math.round((now - new Date(o.createdAt).getTime()) / 60_000));
    return (
      <li key={`${o.id}:${o.status}`}>
        <Fold leaving={leaving.includes(`${o.id}:${o.status}`)}>
          <article className={`tile-in flex flex-col gap-3 rounded-[28px] bg-mist p-4 shadow-[0_0_0_1px_rgb(18_18_18/0.06)] ${fresh.includes(o.id) ? "arrive" : ""}`}
            style={{ "--d": `${Math.min(i, 6) * 50}ms` } as React.CSSProperties}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-2xl font-bold">{o.code}</p>
                <p className="text-sm text-muted">{o.customer || "Walk-in"} · {cups} {cups === 1 ? "cup" : "cups"}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {o.bulk && <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-mist">BULK</span>}
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${o.fulfilment === "pickup" ? "bg-mint" : "bg-sky"}`}>
                  {o.fulfilment === "pickup" ? <><StoreIcon className="mr-1 inline h-3.5 w-3.5" />Pickup</> : <><PinIcon className="mr-1 inline h-3.5 w-3.5" />Delivery</>}
                </span>
              </div>
            </div>
            <OrderItems items={o.items} large />
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <ClockIcon className="h-4 w-4" />
              {o.pickupAt ? <>Due {TIME.format(new Date(o.pickupAt))}</> : <>Placed {mins === 0 ? "just now" : `${mins} min ago`}</>}
            </p>
            <button type="button" disabled={busy === o.id} onClick={() => move(o, to)}
              className={`btn min-h-14 w-full text-lg ${to === "preparing" ? "bg-ink text-mist" : "bg-leaf text-mist"}`}>
              {to === "preparing" ? "Start" : "Ready"}
            </button>
          </article>
        </Fold>
      </li>
    );
  };

  return (
    <div className="section-in">
      <LiveRefresh tables={["orders", "supplies"]} />
      <PageTitle title="Queue" sub={<span className="inline-flex items-center gap-2"><span className="relative flex h-2 w-2"><span className="live-dot absolute inset-0 rounded-full bg-leaf" /><span className="relative h-2 w-2 rounded-full bg-leaf" /></span>Live · new orders appear by themselves</span>} />

      {low.length > 0 && (
        <Link href="/staff/stock" className="swap-in press mb-5 flex items-center gap-3 rounded-[24px] bg-alert px-4 py-3 text-mist">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mist/20 font-bold">!</span>
          <span className="min-w-0 flex-1 text-sm"><b>Low stock:</b> {low.map((s) => `${s.name} (${s.qty} ${s.unit})`).join(", ")}</span>
          <ChevronRightIcon className="h-5 w-5 shrink-0" />
        </Link>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Column title="New" count={newOrders.length} tone="bg-sky" empty="No new orders.">{newOrders.map(card)}</Column>
        <Column title="Making" count={making.length} tone="bg-peach" empty="Nothing in progress.">{making.map(card)}</Column>
      </div>

      {later.length > 0 && (
        <section className="mt-6 rounded-[28px] bg-card p-4">
          <button type="button" onClick={() => setLaterOpen((v) => !v)} aria-expanded={laterOpen} data-open={laterOpen || undefined}
            className="flex w-full items-center justify-between gap-3 text-left">
            <span className="text-xl font-bold">Scheduled later <span className="ml-1 rounded-full bg-ink px-2 py-0.5 text-sm text-mist">{later.length}</span></span>
            <ChevronRightIcon className="chev h-5 w-5" />
          </button>
          <div className="open-rows" data-open={laterOpen || undefined}>
            <div><ul className="grid gap-x-4 pt-4 md:grid-cols-2">{later.map(card)}</ul></div>
          </div>
        </section>
      )}
    </div>
  );
}

function Column({ title, count, tone, empty, children }: { title: string; count: number; tone: string; empty: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-[32px] p-3 ${tone}`}>
      <h2 className="flex items-center gap-2 px-2 pb-3 pt-1 text-xl">
        {title}<span key={count} className="qty-roll rounded-full bg-ink px-2.5 py-0.5 text-sm text-mist">{count}</span>
      </h2>
      {count === 0 && (
        <p className="flex flex-col items-center gap-2 py-10 text-sm text-ink/60"><HotCupIcon className="h-8 w-8" />{empty}</p>
      )}
      <ul>{children}</ul>
    </section>
  );
}
