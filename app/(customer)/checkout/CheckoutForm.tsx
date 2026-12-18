"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useMemo, useState } from "react";
import { AddressSearch } from "@/components/AddressSearch";
import { BottomSheet } from "@/components/BottomSheet";
import dynamic from "next/dynamic";
import { OrderSplash } from "@/components/OrderSplash";
import {
  ArrowLeftIcon, CardIcon, ChevronRightIcon, ClipIcon, ClockIcon, MinusIcon, PinIcon, PlusIcon, QrIcon, StoreIcon, UserIcon, WalletIcon,
} from "@/components/icons";
import { Peso } from "@/components/Peso";
import { cartTotals, useCart } from "@/lib/cart";
import { haptic } from "@/lib/haptics";
import { rememberOrder } from "@/lib/order-history";
import type { Menu } from "@/lib/menu-types";
import { validateProofFile } from "@/lib/proof";
import { repriceCart } from "@/lib/reprice";
import { previewArrival, type EtaModel } from "@/lib/eta";
import { CAFE, haversineKm, type LatLng, type Place, type RouteInfo } from "@/lib/geo";
import { rememberPlace, useLastPlace } from "@/lib/last-place";
import { isBulk, minDownPayment } from "@/lib/rules";
import { placeOnlineOrder, type CheckoutResult } from "./actions";

type Settings = { deliveryFee: number; serviceArea: string; bulkLeadHours: number; minDownPercent: number; gcashName: string; gcashQrUrl: string | null; deliveryMaxKm: number };
// The map library is big: load it only when a delivery address is picked.
const DeliveryMap = dynamic(() => import("@/components/DeliveryMap").then((m) => m.DeliveryMap), {
  ssr: false, loading: () => <div className="h-52 animate-pulse rounded-2xl bg-surface" />,
});
type Opt = { value: string; label: string };

export const PRIVACY_TEXT =
  "We use your name, mobile number and address only to prepare and deliver this order, in line with the Data Privacy Act of 2012.";

const CLOCK = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" });
const manilaNow = () => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());

/**
 * Checkout on one calm screen, food-delivery style: a Pickup/Delivery switch, a few short
 * rows (where, when, who, what, how to pay) that open bottom sheets only when there is a
 * choice to make, and a sticky "Place order" bar with the total.
 */
export function CheckoutForm({ menu, settings, open, days, times, gatewayEnabled, profile, etaModel, queueCups }: {
  menu: Menu; settings: Settings; open: boolean; days: Opt[]; times: Opt[]; gatewayEnabled: boolean;
  etaModel: EtaModel | null; queueCups: number;
  profile: { name: string; phone: string; address: string } | null;
}) {
  const router = useRouter();
  const cart = useCart();
  const { lines, dropped } = useMemo(() => repriceCart(cart.lines, menu), [cart.lines, menu]);
  const { cups, subtotal } = cartTotals(lines);
  const bulk = isBulk(cups);
  const [picked, setFulfilment] = useState<"pickup" | "delivery">("pickup");
  // Delivery leaves as soon as the order is ready: only while the shop is open, and never for bulk orders.
  const deliveryOff = !open ? "Delivery is available during shop hours (Tue–Sat, 6:30 AM–7:00 PM)."
    : bulk ? `Bulk orders are pickup only, scheduled at least ${settings.bulkLeadHours} hours ahead.` : null;
  const fulfilment = deliveryOff ? "pickup" : picked;
  const [when, setWhen] = useState<"asap" | "later">(open && !bulk ? "asap" : "later");
  const [day, setDay] = useState(days[0]?.value ?? "");
  const [time, setTime] = useState("10:00");
  const [payPath, setPayPath] = useState<"qr" | "gateway">(gatewayEnabled ? "gateway" : "qr");
  const [payAmount, setPayAmount] = useState<"full" | "min">("full");
  const [proofName, setProofName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "time" | "pay" | "qr">(null);
  const [state, action, pending] = useActionState<CheckoutResult, FormData>(placeOnlineOrder, {});
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  // Celebrate only a fully successful order; a failed screenshot upload goes straight to tracking.
  const placed = !!state.trackingToken && !state.error;

  const fee = fulfilment === "delivery" ? settings.deliveryFee : 0;
  const total = subtotal + fee;
  const down = minDownPayment(total, settings.minDownPercent);
  const due = payAmount === "min" ? down : total;
  const asapAllowed = open && !bulk;
  const effectiveWhen = fulfilment === "delivery" ? "asap" : asapAllowed ? when : "later";
  const [nowMs] = useState(() => Date.now());
  const saved = useLastPlace();
  const [picked2, setPlace] = useState<Place | null>(null);
  const place = picked2 ?? saved;
  const [route, setRoute] = useState<{ for: string; info: RouteInfo } | null>(null);
  const placeKey = place ? `${place.lat.toFixed(5)},${place.lng.toFixed(5)}` : "";
  useEffect(() => {
    if (!placeKey) return;
    const ctrl = new AbortController();
    const [lat, lng] = placeKey.split(",");
    fetch(`/api/route?lat=${lat}&lng=${lng}`, { signal: ctrl.signal }).then((r) => r.json())
      .then((info: RouteInfo) => setRoute({ for: placeKey, info })).catch(() => {});
    return () => ctrl.abort();
  }, [placeKey]);
  const routeInfo = route?.for === placeKey ? route.info : null;
  const straightKm = place ? haversineKm(CAFE, place) : 0;
  const outside = !!place && straightKm > settings.deliveryMaxKm;
  const moveTo = useCallback(async (p: LatLng) => {
    setPlace({ ...p, title: "Pinned location", subtitle: "Finding the address…" });
    try {
      const r = await fetch(`/api/places/reverse?lat=${p.lat}&lng=${p.lng}`);
      if (r.ok) setPlace(await r.json());
    } catch { /* keep the pin even without an address */ }
  }, []);
  const eta = fulfilment === "delivery" && etaModel
    ? previewArrival({ cups, lines: lines.length, addons: lines.reduce((s, l) => s + l.addonIds.length * l.qty, 0), queueCups, km: routeInfo?.km ?? null }, etaModel, new Date(nowMs))
    : null;
  const dayLabel = days.find((d) => d.value === day)?.label ?? "";
  const isToday = dayLabel.startsWith("Today");
  const now = manilaNow();
  const slots = isToday ? times.filter((t) => t.value > now) : times;
  // A picked time that has already passed today falls back to the next open slot.
  const effTime = slots.some((t) => t.value === time) ? time : slots[0]?.value ?? time;
  const timeLabel = times.find((t) => t.value === effTime)?.label ?? "";

  const { clear, setQty } = cart;
  useEffect(() => {
    if (state.error && !state.trackingToken) haptic("error");
    if (!state.trackingToken) return;
    rememberOrder(state.trackingToken);
    if (fulfilment === "delivery" && place) rememberPlace(place);
    clear();
    if (state.error) router.push(`/track/${state.trackingToken}?upload=failed`); // no splash: there is a step left
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per result; the place at that moment is the one ordered to
  }, [state, clear, router]);
  const afterSplash = useCallback(() => {
    if (state.redirectUrl) window.location.assign(state.redirectUrl);
    else if (state.trackingToken) router.push(`/track/${state.trackingToken}`);
  }, [state, router]);

  if (placed) {
    return <OrderSplash code={state.code} origin={origin} onDone={afterSplash}
      message={state.redirectUrl ? "Taking you to GCash to pay…" : "Taking you to your order…"} />;
  }

  if (cart.lines.length === 0 && !state.trackingToken) {
    return (
      <div className="theme-light flex min-h-[70vh] flex-col items-center justify-center gap-4 text-center">
        <div aria-hidden className="fixed inset-0 -z-10 bg-mist" />
        <h1 className="text-4xl">Your basket is empty</h1>
        <p className="text-muted">Add a drink to start your order.</p>
        <Link href="/" className="btn-primary w-full max-w-xs">Browse the menu</Link>
      </div>
    );
  }

  const rawIndex = (sizeId: string, addonIds: string[]) =>
    cart.lines.findIndex((l) => l.sizeId === sizeId && [...l.addonIds].sort().join() === [...addonIds].sort().join());
  const whenText = effectiveWhen === "asap" ? "As soon as possible" : `${dayLabel} · ${timeLabel}`;
  const payText = payPath === "gateway" ? "GCash" : "GCash QR";

  return (
    <form action={action} className="theme-light flex flex-col gap-3 pb-36">
      <div aria-hidden className="fixed inset-0 -z-10 bg-mist" />
      <input type="hidden" name="lines" value={JSON.stringify(lines.map(({ productId, sizeId, addonIds, qty }) => ({ productId, sizeId, addonIds, qty })))} />
      <input type="hidden" name="fulfilment" value={fulfilment} />
      <input type="hidden" name="when" value={effectiveWhen} />
      {effectiveWhen === "later" && <><input type="hidden" name="day" value={day} /><input type="hidden" name="time" value={effTime} /></>}
      <input type="hidden" name="payPath" value={payPath} />
      <input type="hidden" name="payAmount" value={payAmount} />

      <div className="mb-1 flex items-center gap-3">
        <Link href="/" aria-label="Back to menu" className="press flex h-11 w-11 items-center justify-center rounded-full bg-card"><ArrowLeftIcon /></Link>
        <h1 className="text-3xl">Checkout</h1>
      </div>

      {/* Pickup / Delivery switch with a sliding thumb */}
      <div className="section-in relative grid grid-cols-2 rounded-full bg-card p-1" role="radiogroup" aria-label="Pickup or delivery">
        <span aria-hidden className="seg-thumb absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-ink" data-right={fulfilment === "delivery" || undefined} />
        {(["pickup", "delivery"] as const).map((f) => (
          <button key={f} type="button" role="radio" aria-checked={fulfilment === f} onClick={() => setFulfilment(f)}
            disabled={f === "delivery" && !!deliveryOff}
            className={`relative z-10 h-11 rounded-full text-sm font-semibold transition-colors duration-200 disabled:opacity-40 ${fulfilment === f ? "text-mist" : "text-ink"}`}>
            {f === "pickup" ? "Pickup" : "Delivery"}
          </button>
        ))}
      </div>

      {deliveryOff && <p className="swap-in -mt-1 px-2 text-xs text-muted">{deliveryOff}</p>}

      {dropped.length > 0 && (
        <p role="alert" className="rounded-2xl bg-alert/10 p-3 text-sm text-alert">Removed (no longer on the menu): {dropped.join(", ")}.</p>
      )}

      {/* Where + when */}
      <section style={{ "--d": "40ms" } as React.CSSProperties} className="section-in card flex flex-col divide-y divide-ink/5 p-0">
        {fulfilment === "pickup" ? (
          <div key="pickup" className="swap-in"><Row icon={<StoreIcon />} title="Pick up at Seven Coffee & Tea" sub="Show your order code at the counter" /></div>
        ) : (
          <div key="delivery" className="swap-in flex flex-col gap-3 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold"><span className="text-brand"><PinIcon className="h-4 w-4" /></span>Deliver to</p>
            <AddressSearch place={place} onPick={setPlace} />
            {place && (
              <>
                <DeliveryMap to={place} line={routeInfo?.line} onMove={moveTo} />
                <div key={placeKey} className="swap-in flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm"><b className="block truncate">{place.title}</b><span className="block truncate text-xs text-muted">{place.subtitle}</span></p>
                  {routeInfo && <span className="shrink-0 rounded-full bg-card px-2.5 py-1 text-xs font-semibold">{routeInfo.km.toFixed(1)} km</span>}
                </div>
                <p className="-mt-1 text-xs text-muted">Drag the pin or tap the map if it&apos;s not quite right.</p>
              </>
            )}
            {outside && <p role="alert" className="swap-in rounded-xl bg-alert/10 p-3 text-sm text-alert">That address is outside our delivery area (within {settings.deliveryMaxKm} km of the shop). Pickup is still open.</p>}
            <input name="address_details" placeholder="Unit, floor, gate or landmark (optional)" maxLength={120} defaultValue={profile?.address && !saved ? profile.address : ""}
              className="h-11 rounded-xl bg-surface px-3 text-sm outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-brand/40" />
            {place && <>
              <input type="hidden" name="lat" value={place.lat} /><input type="hidden" name="lng" value={place.lng} />
              <input type="hidden" name="address" value={[place.title, place.subtitle].filter(Boolean).join(", ")} />
            </>}
            <p className="text-xs text-muted">{settings.serviceArea} · <Peso value={settings.deliveryFee} /> delivery fee</p>
          </div>
        )}
        {fulfilment === "delivery" ? (
          <div key="eta" className="swap-in">
            <Row icon={<ClockIcon />} title={eta && place ? <>Arrives around {CLOCK.format(eta.earliest)} – {CLOCK.format(eta.latest)}</> : "As soon as possible"}
              sub={!place ? "Pick your address to see when it arrives" : eta ? `About ${eta.minutes} min after payment · from the queue, the distance and this shop's past deliveries` : "Delivery leaves as soon as your order is ready"} />
          </div>
        ) : (
          <div key="when" className="swap-in">
            <Row icon={<ClockIcon />} title={whenText} sub={!open ? "We're closed now — pick a time for our next opening" : bulk ? `Bulk order: at least ${settings.bulkLeadHours} hours ahead` : "Tap to schedule for later"}
              onClick={() => setSheet("time")} />
          </div>
        )}
      </section>

      {/* Contact */}
      <section style={{ "--d": "80ms" } as React.CSSProperties} className="section-in card flex flex-col gap-2 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><span className="text-brand"><UserIcon className="h-4 w-4" /></span>Your details</p>
        <div className="grid grid-cols-2 gap-2">
          <input name="name" aria-label="Name" placeholder="Name" defaultValue={profile?.name} autoComplete="name" required maxLength={80}
            className="h-11 rounded-xl bg-surface px-3 text-sm outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-brand/40" />
          <input name="phone" aria-label="Mobile number" type="tel" defaultValue={profile?.phone} inputMode="tel" autoComplete="tel" required placeholder="09XX XXX XXXX"
            pattern="(09|\+639)\d{9}" title="09XXXXXXXXX or +639XXXXXXXXX"
            className="h-11 rounded-xl bg-surface px-3 text-sm outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-brand/40" />
        </div>
      </section>

      {/* Order summary with inline quantity */}
      <section style={{ "--d": "120ms" } as React.CSSProperties} className="section-in card p-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">Order summary</p>
          <Link href="/" className="text-sm font-semibold text-brand">Add items</Link>
        </div>
        <ul className="divide-y divide-ink/5">
          {lines.map((l) => {
            const i = rawIndex(l.sizeId, l.addonIds);
            return (
              <li key={`${l.sizeId}-${l.addonIds.join()}`} className="flex items-center gap-3 py-2.5">
                <div className="flex h-9 items-center rounded-full bg-surface">
                  <button type="button" aria-label={`One less ${l.name}`} onClick={() => setQty(i, l.qty - 1)}
                    className="press flex h-9 w-8 items-center justify-center"><MinusIcon className="h-3.5 w-3.5" /></button>
                  <span className="w-4 text-center text-sm font-bold tabular-nums">{l.qty}</span>
                  <button type="button" aria-label={`One more ${l.name}`} onClick={() => setQty(i, l.qty + 1)}
                    className="press flex h-9 w-8 items-center justify-center"><PlusIcon className="h-3.5 w-3.5" /></button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{l.name}</p>
                  <p className="truncate text-xs text-muted">{l.sizeName}{l.addonNames.length > 0 && ` · ${l.addonNames.join(", ")}`}</p>
                </div>
                <Peso value={l.unitPrice * l.qty} className="text-sm font-medium" />
              </li>
            );
          })}
        </ul>
        <dl className="mt-2 space-y-1 border-t border-ink/5 pt-3 text-sm">
          <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd><Peso value={subtotal} /></dd></div>
          {fee > 0 && <div className="flex justify-between text-muted"><dt>Delivery fee</dt><dd><Peso value={fee} /></dd></div>}
          <div className="flex justify-between pt-1 text-base font-semibold"><dt>Total</dt><dd><Peso value={total} /></dd></div>
        </dl>
      </section>

      {/* Payment */}
      <section style={{ "--d": "160ms" } as React.CSSProperties} className="section-in card flex flex-col divide-y divide-ink/5 p-0">
        <Row icon={<WalletIcon />} title={payText} sub={payAmount === "min" ? `${settings.minDownPercent}% now · balance at hand-over` : "Pay in full"}
          onClick={() => setSheet("pay")} />
        {payPath === "qr" && (
          <>
            <Row icon={<QrIcon />} title={<>Scan &amp; send <Peso value={due} /></>} sub={`To ${settings.gcashName} · tap to show the QR`} onClick={() => setSheet("qr")} />
            <label className="row-press flex cursor-pointer items-center gap-3 p-4 active:bg-ink/5">
              <span className="text-brand"><ClipIcon /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{proofName ? "Screenshot attached" : "Attach payment screenshot"}</span>
                <span className={`block truncate text-xs ${fileError ? "text-alert" : "text-muted"}`}>{fileError ?? proofName ?? "JPG, PNG or WEBP · up to 5 MB"}</span>
              </span>
              <ChevronRightIcon className="h-4 w-4 text-muted" />
              <input name="proof" type="file" accept="image/jpeg,image/png,image/webp" required className="sr-only"
                onChange={(e) => { const f = e.target.files?.[0] ?? null; setFileError(validateProofFile(f)); setProofName(f?.name ?? null); }} />
            </label>
            <div className="p-4 pt-3">
              <input name="reference" inputMode="numeric" maxLength={40} placeholder="GCash reference no. (optional)" aria-label="GCash reference number"
                className="h-11 w-full rounded-xl bg-surface px-3 text-sm outline-none placeholder:text-muted/70 focus:ring-2 focus:ring-brand/40" />
            </div>
          </>
        )}
      </section>

      <label className="flex items-start gap-3 px-1 text-xs leading-relaxed text-muted">
        <input type="checkbox" name="privacy" value="yes" required className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--leaf-400)]" />
        <span>{PRIVACY_TEXT}</span>
      </label>

      {state.error && !state.trackingToken && <p role="alert" className="rounded-2xl bg-alert/10 p-3 text-sm font-medium text-alert">{state.error}</p>}

      {/* Sticky total + place order */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center border-t border-ink/5 bg-mist/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="flex w-full max-w-md items-center gap-4">
          <div className="shrink-0">
            <p className="text-xs text-muted">{payAmount === "min" ? "Pay now" : "Total"}</p>
            <Peso value={due} className="text-lg font-bold" />
          </div>
          <button className="btn-accent min-h-12 flex-1"
            onClick={(e) => { haptic("tap"); const r = e.currentTarget.getBoundingClientRect(); setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); }}
            disabled={pending || lines.length === 0 || (payPath === "qr" && !!fileError) || (fulfilment === "delivery" && (!place || outside))}>
            {pending ? "Placing order…" : "Place order"}
          </button>
        </div>
      </div>

      {sheet === "time" && fulfilment === "pickup" && (
        <BottomSheet title="When do you want it?" onClose={() => setSheet(null)}
          footer={(close) => <button type="button" className="btn-primary w-full" onClick={close}>Done</button>}>
          <div className="flex flex-col gap-4 px-5 pb-2">
            <div className="grid grid-cols-2 gap-2">
              <Choice on={effectiveWhen === "asap"} disabled={!asapAllowed} onClick={() => setWhen("asap")}>As soon as possible</Choice>
              <Choice on={effectiveWhen === "later"} onClick={() => setWhen("later")}>Schedule</Choice>
            </div>
            {!asapAllowed && <p className="text-xs text-muted">{!open ? "We're closed right now — you can schedule for our next opening." : `Bulk orders must be scheduled at least ${settings.bulkLeadHours} hours ahead.`}</p>}
            {effectiveWhen === "later" && (
              <>
                <div>
                  <p className="mb-2 text-sm font-semibold">Day</p>
                  <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
                    {days.map((d) => <Choice key={d.value} on={day === d.value} onClick={() => setDay(d.value)} small>{d.label}</Choice>)}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold">Time</p>
                  <div className="grid grid-cols-4 gap-2">
                    {slots.map((t) => <Choice key={t.value} on={effTime === t.value} onClick={() => setTime(t.value)} small>{t.label}</Choice>)}
                  </div>
                  {slots.length === 0 && <p className="text-xs text-muted">No more pickup times today — pick another day.</p>}
                </div>
              </>
            )}
          </div>
        </BottomSheet>
      )}

      {sheet === "pay" && (
        <BottomSheet title="Payment" onClose={() => setSheet(null)}
          footer={(close) => <button type="button" className="btn-primary w-full" onClick={close}>Done</button>}>
          <div className="flex flex-col gap-4 px-5 pb-2">
            <div className="divide-y divide-ink/5 rounded-2xl bg-card">
              {gatewayEnabled && <PayOption icon={<WalletIcon />} label="GCash" sub="Pay online, confirmed instantly" on={payPath === "gateway"} onClick={() => setPayPath("gateway")} />}
              <PayOption icon={<QrIcon />} label="GCash QR" sub="Scan the shop's QR, attach a screenshot" on={payPath === "qr"} onClick={() => setPayPath("qr")} />
              <PayOption icon={<CardIcon />} label="Card" sub="Coming soon" on={false} disabled />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">How much now?</p>
              <div className="grid grid-cols-2 gap-2">
                <Choice on={payAmount === "full"} onClick={() => setPayAmount("full")}><span className="block">Full</span><Peso value={total} className="text-xs opacity-80" /></Choice>
                <Choice on={payAmount === "min"} onClick={() => setPayAmount("min")}><span className="block">{settings.minDownPercent}% now</span><Peso value={down} className="text-xs opacity-80" /></Choice>
              </div>
            </div>
          </div>
        </BottomSheet>
      )}

      {sheet === "qr" && (
        <BottomSheet title="Scan to pay" onClose={() => setSheet(null)}
          footer={(close) => <button type="button" className="btn-primary w-full" onClick={close}>I&apos;ve paid</button>}>
          <div className="flex flex-col items-center gap-3 px-5 pb-4 text-center">
            <p className="text-sm">Send exactly <Peso value={due} className="font-bold" /> to <b>{settings.gcashName}</b></p>
            {settings.gcashQrUrl
              ? <img src={settings.gcashQrUrl} alt={`GCash QR code for ${settings.gcashName}`} className="w-60 rounded-2xl bg-white p-3" />
              : <p className="w-full rounded-2xl bg-card p-6 text-sm text-muted">The shop&apos;s QR code will appear here once the admin uploads it.</p>}
            <p className="text-xs text-muted">Then attach the screenshot of your GCash receipt.</p>
          </div>
        </BottomSheet>
      )}
    </form>
  );
}

function Row({ icon, title, sub, onClick }: { icon: React.ReactNode; title: React.ReactNode; sub?: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="text-brand">{icon}</span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-semibold">{title}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
      {onClick && <ChevronRightIcon className="h-4 w-4 text-muted" />}
    </>
  );
  return onClick
    ? <button type="button" onClick={onClick} className="row-press flex w-full items-center gap-3 p-4 active:bg-ink/5">{inner}</button>
    : <div className="flex items-center gap-3 p-4">{inner}</div>;
}

function Choice({ on, onClick, disabled, small, children }: { on: boolean; onClick: () => void; disabled?: boolean; small?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick}
      className={`press shrink-0 rounded-2xl px-3 font-semibold disabled:opacity-35 ${small ? "h-10 text-xs" : "min-h-12 py-2 text-sm"} ${on ? "bg-brand text-mist" : "bg-card text-ink"}`}>
      {children}
    </button>
  );
}

function PayOption({ icon, label, sub, on, onClick, disabled }: { icon: React.ReactNode; label: string; sub: string; on: boolean; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="radio" aria-checked={on} disabled={disabled} onClick={onClick}
      className="flex w-full items-center gap-3 p-4 text-left active:bg-ink/5 disabled:opacity-40">
      <span className="text-brand">{icon}</span>
      <span className="flex-1"><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-muted">{sub}</span></span>
      <span className={`option-mark flex h-5 w-5 items-center justify-center rounded-full border-2 ${on ? "border-brand bg-brand" : "border-ink/30"}`}>
        {on && <span className="h-2 w-2 rounded-full bg-mist" />}
      </span>
    </button>
  );
}
