"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";
import { Peso } from "@/components/Peso";
import { cartTotals, useCart } from "@/lib/cart";
import type { Menu } from "@/lib/menu-types";
import { validateProofFile } from "@/lib/proof";
import { repriceCart } from "@/lib/reprice";
import { isBulk, minDownPayment } from "@/lib/rules";
import { placeOnlineOrder, type CheckoutResult } from "./actions";

type Settings = { deliveryFee: number; serviceArea: string; bulkLeadHours: number; minDownPercent: number; gcashName: string; gcashQrUrl: string | null };
type Opt = { value: string; label: string };

export const PRIVACY_TEXT =
  "We use your name, mobile number and address only to prepare and deliver this order, in line with the Data Privacy Act of 2012.";

export function CheckoutForm({ menu, settings, open, days, times, gatewayEnabled }: {
  menu: Menu; settings: Settings; open: boolean; days: Opt[]; times: Opt[]; gatewayEnabled: boolean;
}) {
  const router = useRouter();
  const cart = useCart();
  const { lines, dropped } = useMemo(() => repriceCart(cart.lines, menu), [cart.lines, menu]);
  const { cups, subtotal } = cartTotals(lines);
  const bulk = isBulk(cups);
  const [fulfilment, setFulfilment] = useState<"pickup" | "delivery">("pickup");
  const [when, setWhen] = useState<"asap" | "later">(open && !bulk ? "asap" : "later");
  const [payPath, setPayPath] = useState<"qr" | "gateway">(gatewayEnabled ? "gateway" : "qr");
  const [payAmount, setPayAmount] = useState<"full" | "min">("full");
  const [fileError, setFileError] = useState<string | null>(null);
  const [state, action, pending] = useActionState<CheckoutResult, FormData>(placeOnlineOrder, {});

  const fee = fulfilment === "delivery" ? settings.deliveryFee : 0;
  const total = subtotal + fee;
  const due = payAmount === "min" ? minDownPayment(total, settings.minDownPercent) : total;
  const asapAllowed = open && !bulk;
  const effectiveWhen = asapAllowed ? when : "later";

  const { clear } = cart;
  useEffect(() => {
    if (state.redirectUrl) { clear(); window.location.assign(state.redirectUrl); }
    else if (state.trackingToken) { clear(); router.push(`/track/${state.trackingToken}${state.error ? "?upload=failed" : ""}`); }
  }, [state, clear, router]);

  if (cart.lines.length === 0 && !state.trackingToken) {
    return (
      <div className="card flex flex-col items-center gap-4 py-10 text-center">
        <p className="text-lg font-semibold">Your cart is empty.</p>
        <Link href="/" className="btn-primary">Browse the menu</Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <input type="hidden" name="lines" value={JSON.stringify(lines.map(({ productId, sizeId, addonIds, qty }) => ({ productId, sizeId, addonIds, qty })))} />
      {dropped.length > 0 && (
        <p role="alert" className="rounded-xl bg-alert/10 p-3 text-sm text-alert">
          No longer on the menu, removed from this order: {dropped.join(", ")}.
        </p>
      )}

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">How do you want it?</h2>
        <input type="hidden" name="fulfilment" value={fulfilment} />
        <div className="grid grid-cols-2 gap-2">
          {(["pickup", "delivery"] as const).map((f) => (
            <button type="button" key={f} aria-pressed={fulfilment === f} onClick={() => setFulfilment(f)}
              className={`btn border ${fulfilment === f ? "border-caramel bg-caramel/20" : "border-espresso/15 bg-white"}`}>
              {f === "pickup" ? "Pick up" : "Delivery"}
            </button>
          ))}
        </div>
        {fulfilment === "delivery" && (
          <div>
            <label className="label" htmlFor="address">Delivery address</label>
            <textarea id="address" name="address" rows={2} className="field py-2" required placeholder="House no., street, barangay, landmark" />
            <p className="mt-1 text-sm text-roast">{settings.serviceArea} · Delivery fee <Peso value={settings.deliveryFee} /></p>
          </div>
        )}
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">When?</h2>
        {!open && <p className="rounded-lg bg-caramel/20 p-3 text-sm">We&apos;re closed right now — you can schedule for our next opening.</p>}
        {bulk && <p className="rounded-lg bg-caramel/20 p-3 text-sm">Bulk order ({cups} cups): schedule at least {settings.bulkLeadHours} hours ahead. At least {settings.minDownPercent}% down payment.</p>}
        <input type="hidden" name="when" value={effectiveWhen} />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={!asapAllowed} aria-pressed={effectiveWhen === "asap"} onClick={() => setWhen("asap")}
            className={`btn border ${effectiveWhen === "asap" ? "border-caramel bg-caramel/20" : "border-espresso/15 bg-white"}`}>As soon as possible</button>
          <button type="button" aria-pressed={effectiveWhen === "later"} onClick={() => setWhen("later")}
            className={`btn border ${effectiveWhen === "later" ? "border-caramel bg-caramel/20" : "border-espresso/15 bg-white"}`}>Schedule</button>
        </div>
        {effectiveWhen === "later" && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label" htmlFor="day">Day</label>
              <select id="day" name="day" className="field">{days.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select>
            </div>
            <div>
              <label className="label" htmlFor="time">Time</label>
              <select id="time" name="time" className="field" defaultValue="10:00">{times.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
            </div>
          </div>
        )}
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Your details</h2>
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" autoComplete="name" className="field" required maxLength={80} />
        </div>
        <div>
          <label className="label" htmlFor="phone">Mobile number</label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" required
            placeholder="09171234567" pattern="(09|\+639)\d{9}" title="09XXXXXXXXX or +639XXXXXXXXX" />
        </div>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Payment</h2>
        <input type="hidden" name="payPath" value={payPath} />
        <div className="flex flex-col gap-2">
          {gatewayEnabled && (
            <button type="button" aria-pressed={payPath === "gateway"} onClick={() => setPayPath("gateway")}
              className={`btn justify-start border ${payPath === "gateway" ? "border-caramel bg-caramel/20" : "border-espresso/15 bg-white"}`}>GCash (pay online)</button>
          )}
          <button type="button" aria-pressed={payPath === "qr"} onClick={() => setPayPath("qr")}
            className={`btn justify-start border ${payPath === "qr" ? "border-caramel bg-caramel/20" : "border-espresso/15 bg-white"}`}>GCash QR (scan &amp; upload screenshot)</button>
          <button type="button" disabled className="btn justify-between border border-espresso/15 bg-white">
            <span>Card</span><span className="text-sm font-normal">Coming soon</span>
          </button>
        </div>

        <input type="hidden" name="payAmount" value={payAmount} />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={payAmount === "full"} onClick={() => setPayAmount("full")}
            className={`btn flex-col gap-0 border ${payAmount === "full" ? "border-caramel bg-caramel/20" : "border-espresso/15 bg-white"}`}>
            <span>Pay in full</span><Peso value={total} className="text-sm font-normal" />
          </button>
          <button type="button" aria-pressed={payAmount === "min"} onClick={() => setPayAmount("min")}
            className={`btn flex-col gap-0 border ${payAmount === "min" ? "border-caramel bg-caramel/20" : "border-espresso/15 bg-white"}`}>
            <span>{settings.minDownPercent}% now</span><Peso value={minDownPayment(total, settings.minDownPercent)} className="text-sm font-normal" />
          </button>
        </div>
        {payAmount === "min" && <p className="text-sm text-roast">Pay the balance when you pick up or on delivery.</p>}

        {payPath === "qr" && (
          <div className="flex flex-col gap-3 rounded-xl bg-cream p-3">
            <p className="text-sm">1. Scan with GCash and send exactly <Peso value={due} className="font-bold" /> to <b>{settings.gcashName}</b>.</p>
            {settings.gcashQrUrl
              ? <img src={settings.gcashQrUrl} alt={`GCash QR code for ${settings.gcashName}`} className="mx-auto w-56 rounded-xl bg-white p-2" />
              : <p className="rounded-lg bg-white p-4 text-center text-sm text-roast">The shop&apos;s QR code will appear here once the admin uploads it.</p>}
            <p className="text-sm">2. Upload the screenshot of your GCash receipt.</p>
            <div>
              <label className="label" htmlFor="reference">GCash reference no. (optional)</label>
              <input id="reference" name="reference" inputMode="numeric" className="field" maxLength={40} />
            </div>
            <div>
              <label className="label" htmlFor="proof">Payment screenshot</label>
              <input id="proof" name="proof" type="file" accept="image/jpeg,image/png,image/webp" className="field py-2" required
                onChange={(e) => setFileError(validateProofFile(e.target.files?.[0] ?? null))} />
              {fileError && <p role="alert" className="mt-1 text-sm font-medium text-alert">{fileError}</p>}
            </div>
          </div>
        )}
      </section>

      <section className="card flex flex-col gap-2">
        {lines.map((l) => (
          <div key={`${l.sizeId}-${l.addonIds.join()}`} className="flex justify-between gap-3 text-sm">
            <span>{l.qty} × {l.name} ({l.sizeName}){l.addonNames.length > 0 && ` + ${l.addonNames.join(", ")}`}</span>
            <Peso value={l.unitPrice * l.qty} />
          </div>
        ))}
        {fee > 0 && <div className="flex justify-between text-sm"><span>Delivery fee</span><Peso value={fee} /></div>}
        <div className="flex justify-between border-t border-espresso/10 pt-2 text-lg font-bold"><span>Total</span><Peso value={total} /></div>
      </section>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="privacy" value="yes" required className="mt-1 h-5 w-5 accent-espresso" />
        <span>{PRIVACY_TEXT}</span>
      </label>

      {state.error && !state.trackingToken && <p role="alert" className="rounded-xl bg-alert/10 p-3 text-sm font-medium text-alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending || lines.length === 0 || !!fileError}>
        {pending ? "Placing order…" : `Place order · Pay`}&nbsp;<Peso value={due} />
      </button>
    </form>
  );
}
