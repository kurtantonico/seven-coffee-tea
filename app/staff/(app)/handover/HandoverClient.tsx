"use client";

import { useState, useTransition } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { BagIcon, PinIcon, StoreIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { StatusBadge } from "@/components/StatusBadge";
import { Fold } from "@/components/staff/Fold";
import { LiveRefresh } from "@/components/staff/LiveRefresh";
import { OrderItems } from "@/components/staff/OrderItems";
import { Empty, PageTitle } from "@/components/staff/PageTitle";
import { useToast } from "@/components/staff/Toast";
import { CAFE } from "@/lib/geo";
import { haptic } from "@/lib/haptics";
import type { StaffOrder } from "@/lib/staff-orders";
import type { OrderStatus } from "@/lib/types";
import { advance, collectBalance } from "./actions";

/** Ready orders going out: collect any balance, then Picked up / Out for delivery / Delivered. */
export function HandoverClient({ orders }: { orders: StaffOrder[] }) {
  const [leaving, setLeaving] = useState<string[]>([]);
  const [collect, setCollect] = useState<StaffOrder | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();

  const move = async (o: StaffOrder, to: OrderStatus, done: string) => {
    setBusy(o.id);
    const final = to === "picked_up" || to === "delivered";
    if (final) setLeaving((l) => [...l, o.id]);
    const err = await advance(o.id, o.status, to);
    setBusy(null);
    if (err) { setLeaving((l) => l.filter((x) => x !== o.id)); haptic("error"); toast(err, "error"); return; }
    haptic(final ? "success" : "tap");
    toast(done);
  };

  return (
    <div className="section-in">
      <LiveRefresh />
      <PageTitle title="Hand-over" sub="Ready orders. Collect what's left, then hand them over." />
      {orders.length === 0 && <Empty icon={<BagIcon className="h-9 w-9" />} title="Nothing ready yet" text="Orders show up here when the barista marks them ready." tone="bg-peach" />}
      <ul className="grid gap-x-4 md:grid-cols-2 xl:grid-cols-3">
        {orders.map((o, i) => {
          const due = o.total - o.paid;
          const pickup = o.fulfilment === "pickup";
          return (
            <li key={o.id}>
              <Fold leaving={leaving.includes(o.id)}>
                <article className={`tile-in flex h-full flex-col gap-3 rounded-[28px] p-4 ${pickup ? "bg-mint" : "bg-sky"}`} style={{ "--d": `${Math.min(i, 8) * 50}ms` } as React.CSSProperties}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-2xl font-bold">{o.code}</p>
                      <p className="text-sm">{o.customer || "Walk-in"}{o.phone && ` · ${o.phone}`}</p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    {pickup ? <><StoreIcon className="h-4 w-4" />Pickup</> : <><PinIcon className="h-4 w-4 shrink-0" /><span className="truncate">{o.address}</span></>}
                  </p>
                  {o.dropoff && (
                    <a href={`https://www.google.com/maps/dir/?api=1&origin=${CAFE.lat},${CAFE.lng}&destination=${o.dropoff.lat},${o.dropoff.lng}&travelmode=two-wheeler`}
                      target="_blank" rel="noopener noreferrer" className="press -mt-1 flex w-fit items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-sm font-semibold">
                      Directions{o.dropoff.km != null && ` · ${o.dropoff.km.toFixed(1)} km`}
                    </a>
                  )}
                  <div className="rounded-2xl bg-mist/70 p-3"><OrderItems items={o.items} /></div>
                  <div className="mt-auto flex flex-col gap-2">
                    {due > 0 ? (
                      <button type="button" className="btn w-full bg-ink text-mist" onClick={() => setCollect(o)}>Collect <Peso value={due} className="ml-1" /></button>
                    ) : (
                      <p className="text-center text-sm font-semibold text-leaf">Paid in full</p>
                    )}
                    {pickup && <button type="button" disabled={due > 0 || busy === o.id} className="btn w-full bg-mist" onClick={() => move(o, "picked_up", `${o.code} picked up`)}>Picked up</button>}
                    {!pickup && o.status === "ready" && <button type="button" disabled={busy === o.id} className="btn w-full bg-mist" onClick={() => move(o, "out_for_delivery", `${o.code} is out for delivery`)}>Out for delivery</button>}
                    {!pickup && o.status === "out_for_delivery" && <button type="button" disabled={due > 0 || busy === o.id} className="btn w-full bg-mist" onClick={() => move(o, "delivered", `${o.code} delivered`)}>Delivered</button>}
                  </div>
                </article>
              </Fold>
            </li>
          );
        })}
      </ul>
      {collect && <CollectSheet order={collect} onClose={() => setCollect(null)} onDone={(m) => { haptic("success"); toast(m); }} onError={(e) => toast(e, "error")} />}
    </div>
  );
}

function CollectSheet({ order, onClose, onDone, onError }: {
  order: StaffOrder; onClose: () => void; onDone: (m: string) => void; onError: (e: string) => void;
}) {
  const due = order.total - order.paid;
  const [method, setMethod] = useState<"cash" | "gcash">("cash");
  const [pending, start] = useTransition();
  return (
    <BottomSheet title={`Collect for ${order.code}`} onClose={onClose}
      footer={(close) => (
        <button className="btn-primary w-full justify-between px-6" disabled={pending}
          onClick={() => start(async () => {
            const err = await collectBalance(order.id, method, due);
            if (err) { onError(err); return; }
            onDone(`Collected for ${order.code}`); close();
          })}>
          <span>{pending ? "Saving…" : `Received by ${method === "cash" ? "cash" : "GCash"}`}</span><Peso value={due} />
        </button>
      )}>
      <div className="flex flex-col gap-4 px-5 pb-4">
        <div className="rounded-2xl bg-card p-4">
          <p className="text-sm text-muted">Balance due</p>
          <p className="text-3xl font-bold"><Peso value={due} /></p>
          <p className="text-xs text-muted">Total <Peso value={order.total} /> · paid <Peso value={order.paid} /></p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(["cash", "gcash"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)}
              className={`chip press min-h-12 rounded-2xl font-semibold ${method === m ? "bg-ink text-mist" : "bg-card"}`}>{m === "cash" ? "Cash" : "GCash"}</button>
          ))}
        </div>
      </div>
    </BottomSheet>
  );
}
