"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { RouteInfo } from "@/lib/geo";
import { Peso } from "@/components/Peso";
import { STATUS_LABEL, StatusBadge } from "@/components/StatusBadge";
import { validateProofFile } from "@/lib/proof";
import type { TrackedOrder } from "@/lib/tracking";
import type { OrderStatus } from "@/lib/types";

type View = Omit<TrackedOrder, "orderId">;
const DeliveryMap = dynamic(() => import("@/components/DeliveryMap").then((m) => m.DeliveryMap), { ssr: false });

const PICKUP_STEPS: OrderStatus[] = ["received", "preparing", "ready", "picked_up"];
const DELIVERY_STEPS: OrderStatus[] = ["received", "preparing", "ready", "out_for_delivery", "delivered"];
const TIME = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function TrackClient({ token, initial, uploadFailed }: { token: string; initial: View; uploadFailed: boolean }) {
  const [order, setOrder] = useState(initial);
  const done = ["picked_up", "delivered", "cancelled"].includes(order.status);

  useEffect(() => {
    if (done) return;
    const id = setInterval(async () => {
      const res = await fetch(`/api/track/${token}`, { cache: "no-store" });
      if (res.ok) setOrder(await res.json());
    }, 3000);
    return () => clearInterval(id);
  }, [token, done]);

  const steps = order.fulfilment === "delivery" ? DELIVERY_STEPS : PICKUP_STEPS;
  const at = steps.indexOf(order.status);

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-col gap-2">
        <p className="text-sm text-muted">Order code — show this at the counter</p>
        <p className="text-3xl font-black tracking-wide">{order.code}</p>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          {order.pickupAt && <span className="text-sm text-muted">{order.fulfilment === "pickup" ? "Pickup" : "Delivery"}: {TIME.format(new Date(order.pickupAt))}</span>}
        </div>
      </div>

      {order.eta && <ArrivalCard eta={order.eta} status={order.status} />}
      {order.dropoff && !["delivered", "cancelled"].includes(order.status) && <RouteMap to={order.dropoff} />}
      {order.fulfilment === "delivery" && ["awaiting_payment", "awaiting_verification"].includes(order.status) && (
        <p className="card text-sm text-muted">Your arrival time shows here once the payment is confirmed.</p>
      )}

      {order.status === "awaiting_verification" && (
        <p className="card text-sm">We got your GCash screenshot. The cashier is checking it — this page updates by itself.</p>
      )}
      {order.status === "cancelled" && (
        <p className="card text-sm text-alert">This order was cancelled.{order.cancelReason ? ` Reason: ${order.cancelReason}` : ""}</p>
      )}

      {at >= 0 && (
        <ol className="card flex flex-col gap-3" aria-label="Order progress">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-3">
              <span data-on={i <= at || undefined}
                className={`step-dot relative flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${i <= at ? "bg-leaf text-mist" : "bg-ink/10 text-muted"}`}>
                {i < at ? "✓" : i + 1}
                {/* One ring pulse when the order becomes ready or is delivered (row 3). */}
                {i === at && (s === "ready" || s === "delivered") && (
                  <span key={s} aria-hidden className="step-ring absolute inset-0 rounded-full bg-leaf" />
                )}
              </span>
              <span className={i === at ? "font-bold" : i < at ? "" : "text-muted"}>{STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}

      {order.status === "awaiting_payment" && order.payOnline && <PayOnline token={token} order={order} />}
      {order.status === "awaiting_payment" && !order.payOnline && (
        <ReUpload token={token} order={order} reason={order.rejectReason ?? (uploadFailed ? "Your screenshot did not upload. Please try again." : null)}
          onDone={async () => { const r = await fetch(`/api/track/${token}`, { cache: "no-store" }); if (r.ok) setOrder(await r.json()); }} />
      )}

      <div className="card flex flex-col gap-2">
        {order.items.map((i, k) => (
          <div key={k} className="flex justify-between gap-3 text-sm">
            <span>{i.qty} × {i.name} ({i.size}){i.addons.length > 0 && ` + ${i.addons.join(", ")}`}</span>
            <Peso value={i.lineTotal} />
          </div>
        ))}
        <div className="flex justify-between border-t border-ink/10 pt-2 font-bold"><span>Total</span><Peso value={order.total} /></div>
        <div className="flex justify-between text-sm"><span>Paid</span><Peso value={order.amountPaid} /></div>
        {order.balance > 0 && !["cancelled", "awaiting_verification"].includes(order.status) && (
          <div className="flex justify-between text-sm font-semibold text-alert"><span>Balance due</span><Peso value={order.balance} /></div>
        )}
      </div>
      <p className="text-center text-xs text-muted">Keep this page open or bookmark it to follow your order.</p>
    </div>
  );
}

const CLOCK = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
const STAGE: Partial<Record<OrderStatus, string>> = {
  received: "Your order is in the queue", preparing: "Your drinks are being made",
  ready: "Waiting for the rider", out_for_delivery: "On the way to you",
};

/** Estimated arrival for a delivery order, as a range (it narrows as the order moves along). */
function ArrivalCard({ eta, status }: { eta: NonNullable<View["eta"]>; status: OrderStatus }) {
  const range = `${CLOCK.format(new Date(eta.earliest))} – ${CLOCK.format(new Date(eta.latest))}`;
  return (
    <section className="card bg-mint" aria-live="polite">
      <p className="text-sm font-semibold text-ink/70">Estimated arrival</p>
      <p key={range} className="swap-in mt-1 text-3xl font-bold tabular-nums">{range}</p>
      <p className="mt-1 text-sm text-ink/70">
        {STAGE[status]} · about {eta.minutes} min
      </p>
      <p className="mt-2 text-xs text-ink/55">
        {eta.trainedOn >= 10 ? `Based on ${eta.trainedOn} recent deliveries from this shop.` : "An early estimate. It gets sharper as the shop completes more deliveries."}
      </p>
    </section>
  );
}

/** The café, the delivery pin and the road between them. */
function RouteMap({ to }: { to: { lat: number; lng: number } }) {
  const [line, setLine] = useState<RouteInfo["line"]>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/route?lat=${to.lat}&lng=${to.lng}`, { signal: ctrl.signal }).then((r) => r.json()).then((r: RouteInfo) => setLine(r.line)).catch(() => {});
    return () => ctrl.abort();
  }, [to.lat, to.lng]);
  return <DeliveryMap to={to} line={line} className="h-56" />;
}

function ReUpload({ token, order, reason, onDone }: { token: string; order: View; reason: string | null; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState<"full" | "min">("full");
  return (
    <form className="card flex flex-col gap-3" onSubmit={async (e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const bad = validateProofFile(form.get("proof") as File | null);
      if (bad) return setError(bad);
      setBusy(true); setError(null);
      const res = await fetch(`/api/track/${token}`, { method: "POST", body: form });
      setBusy(false);
      if (!res.ok) return setError((await res.json()).error ?? "Upload failed. Please try again.");
      onDone();
    }}>
      <h2 className="font-bold">Send your GCash payment</h2>
      {reason && <p role="alert" className="rounded-lg bg-alert/10 p-3 text-sm text-alert">{reason}</p>}
      <input type="hidden" name="amount" value={amount} />
      {order.minDown < order.balance && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={amount === "full"} onClick={() => setAmount("full")} className={`btn flex-col gap-0 ${amount === "full" ? "bg-brand text-mist" : "bg-surface"}`}>
            <span>Full</span><Peso value={order.balance} className="text-sm font-normal" />
          </button>
          <button type="button" aria-pressed={amount === "min"} onClick={() => setAmount("min")} className={`btn flex-col gap-0 ${amount === "min" ? "bg-brand text-mist" : "bg-surface"}`}>
            <span>Down payment</span><Peso value={order.minDown} className="text-sm font-normal" />
          </button>
        </div>
      )}
      <div>
        <label className="label" htmlFor="reference">GCash reference no. (optional)</label>
        <input id="reference" name="reference" className="field" maxLength={40} />
      </div>
      <div>
        <label className="label" htmlFor="proof">Payment screenshot</label>
        <input id="proof" name="proof" type="file" accept="image/jpeg,image/png,image/webp" className="field py-2" required />
      </div>
      {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
      <button className="btn-primary" disabled={busy}>{busy ? "Uploading…" : "Upload screenshot"}</button>
    </form>
  );
}

/** The order was left unpaid on PayMongo (e.g. "Back to merchant"): start a fresh GCash checkout. */
function PayOnline({ token, order }: { token: string; order: View }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState<"full" | "min">("full");
  return (
    <div className="card flex flex-col gap-3">
      <h2 className="font-bold">Finish paying with GCash</h2>
      <p className="text-sm text-muted">Your order is saved. Pay to send it to the barista.</p>
      {order.minDown < order.balance && (
        <div className="grid grid-cols-2 gap-2">
          {(["full", "min"] as const).map((a) => (
            <button key={a} type="button" aria-pressed={amount === a} onClick={() => setAmount(a)}
              className={`btn flex-col gap-0 ${amount === a ? "bg-brand text-mist" : "bg-surface"}`}>
              <span>{a === "full" ? "Full" : "Down payment"}</span>
              <Peso value={a === "full" ? order.balance : order.minDown} className="text-sm font-normal" />
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
      <button type="button" className="btn-primary" disabled={busy} onClick={async () => {
        setBusy(true); setError(null);
        const r = await fetch(`/api/track/${token}/pay`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.redirectUrl) { window.location.assign(j.redirectUrl); return; }
        setBusy(false); setError(j.error ?? "Could not start the GCash payment.");
      }}>{busy ? "Opening GCash…" : "Pay with GCash"}</button>
    </div>
  );
}
