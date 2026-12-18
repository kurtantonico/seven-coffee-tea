"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { DrinkImage } from "@/components/DrinkImage";
import { MinusIcon, PlusIcon } from "@/components/icons";
import { OrderSplash } from "@/components/OrderSplash";
import { Peso } from "@/components/Peso";
import { ProductSheet } from "@/components/ProductSheet";
import { pop, quickItem } from "@/components/ProductTile";
import { useToast } from "@/components/staff/Toast";
import { addLine, cartTotals, type CartItem } from "@/lib/cart";
import { haptic } from "@/lib/haptics";
import type { Menu, MenuProduct } from "@/lib/menu-types";
import { formatPeso, pesosToCentavos } from "@/lib/money";
import { tileFor } from "@/lib/tiles";
import { saveWalkin } from "./actions";

type Pay = "cash" | "gcash" | "later";
const PAY: { id: Pay; label: string }[] = [
  { id: "cash", label: "Cash" }, { id: "gcash", label: "GCash" }, { id: "later", label: "Pay at pickup" },
];

/**
 * Counter in three taps: tap a drink (default size, qty 1) → Review → Confirm.
 * Long-press a drink, or its "Options" chip, for sizes and add-ons.
 */
export function CounterClient({ menu }: { menu: Menu }) {
  const [cat, setCat] = useState<string | "all">("all");
  const [lines, setLines] = useState<CartItem[]>([]);
  const [name, setName] = useState("");
  const [options, setOptions] = useState<{ p: MenuProduct; tile: string; category: string } | null>(null);
  const [review, setReview] = useState(false);
  const [saved, setSaved] = useState<{ code: string; origin: { x: number; y: number } | null } | null>(null);
  const toast = useToast();

  const products = useMemo(() => menu.categories.flatMap((c) => c.products.map((p) => ({ p, category: c.name }))), [menu]);
  const shown = cat === "all" ? products : products.filter((x) => x.p.categoryId === cat);
  const { cups, subtotal } = cartTotals(lines);

  const add = (item: CartItem) => { setLines((l) => addLine(l, item)); haptic("tick"); };
  const setQty = (i: number, qty: number) =>
    setLines((l) => (qty <= 0 ? l.filter((_, j) => j !== i) : l.map((x, j) => (j === i ? { ...x, qty } : x))));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <section className="section-in min-w-0">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl sm:text-4xl">Counter</h1>
            <p className="mt-1 text-sm text-muted">Tap a drink to add it. Hold it for sizes and add-ons.</p>
          </div>
        </div>
        <div role="tablist" aria-label="Categories" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {[{ id: "all", name: "All" }, ...menu.categories].map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
              className={`chip press whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold ${cat === c.id ? "bg-ink text-mist" : "bg-card text-ink"}`}>
              {c.name}
            </button>
          ))}
        </div>
        <ul key={cat} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {shown.map(({ p, category }, i) => (
            <li key={p.id} className="tile-in" style={{ "--d": `${Math.min(i, 10) * 35}ms` } as React.CSSProperties}>
              <CounterTile p={p} tile={tileFor(i)} category={category}
                onAdd={() => add(quickItem(p))} onOptions={() => setOptions({ p, tile: tileFor(i), category })} />
            </li>
          ))}
        </ul>
      </section>

      <aside className="lg:sticky lg:top-36 lg:self-start">
        <div className="hidden rounded-[28px] bg-ink p-4 text-mist lg:block">
          <Ticket lines={lines} setQty={setQty} name={name} setName={setName} />
          <div className="mt-4 flex items-center justify-between border-t border-mist/10 pt-4">
            <span className="text-mist/70">{cups} {cups === 1 ? "cup" : "cups"}</span>
            <Peso value={subtotal} className="text-2xl font-bold" />
          </div>
          <button className="btn mt-4 w-full bg-lime text-mist" disabled={!lines.length} onClick={() => setReview(true)}>Review order</button>
        </div>
      </aside>

      {/* Phone / small tablet: a bar at the bottom, like the customer's View basket bar. */}
      {lines.length > 0 && (
        <div className="basket-bar fixed inset-x-0 bottom-0 z-30 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
          <button onClick={() => setReview(true)} className="btn mx-auto flex w-full max-w-xl justify-between bg-ink px-6 text-mist shadow-xl">
            <span>Review · {cups} {cups === 1 ? "cup" : "cups"}</span><Peso value={subtotal} />
          </button>
        </div>
      )}

      {options && (
        <ProductSheet product={options.p} addons={menu.addons} tile={options.tile} category={options.category}
          onAdd={add} onClose={() => setOptions(null)} />
      )}
      {review && (
        <ReviewSheet lines={lines} setQty={setQty} name={name} setName={setName} onClose={() => setReview(false)}
          onSaved={(code, origin) => { setReview(false); setSaved({ code, origin }); }}
          onError={(e) => toast(e, "error")} />
      )}
      {saved && (
        <OrderSplash code={saved.code} origin={saved.origin} title="Order saved" message="Sent to the barista queue."
          onDone={() => { setSaved(null); setLines([]); setName(""); }} />
      )}
    </div>
  );
}

function CounterTile({ p, tile, category, onAdd, onOptions }: {
  p: MenuProduct; tile: string; category: string; onAdd: () => void; onOptions: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const def = p.sizes.find((s) => s.isDefault) ?? p.sizes[0];
  const cancel = () => { if (hold.current) clearTimeout(hold.current); hold.current = null; };
  return (
    <div className={`relative overflow-hidden rounded-[24px] ${tile}`}>
      <button ref={ref} type="button" aria-label={`Add ${p.name}, ${def.name}`}
        onPointerDown={() => { held.current = false; hold.current = setTimeout(() => { held.current = true; haptic("tap"); onOptions(); }, 450); }}
        onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel} onContextMenu={(e) => e.preventDefault()}
        onClick={() => { if (held.current) return; onAdd(); pop(ref.current, 1.04); }}
        className="press flex min-h-44 w-full select-none flex-col p-3 text-left [-webkit-touch-callout:none]">
        <span className="pr-16 font-bold leading-tight">{p.name}</span>
        <DrinkImage src={p.imageUrl} name={p.name} category={category} className="mx-auto my-1 h-24 w-auto flex-1" />
        <span className="flex items-center justify-between">
          <Peso value={def.price} className="rounded-full bg-mist/70 px-2.5 py-1 text-sm font-semibold" />
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-mist"><PlusIcon className="h-4 w-4" /></span>
        </span>
      </button>
      <button type="button" onClick={onOptions} aria-label={`${p.name} options`}
        className="press absolute right-2 top-2 rounded-full bg-mist px-2.5 py-1 text-xs font-semibold">Options</button>
    </div>
  );
}

function Ticket({ lines, setQty, name, setName, light }: {
  lines: CartItem[]; setQty: (i: number, q: number) => void; name: string; setName: (s: string) => void; light?: boolean;
}) {
  const muted = light ? "text-muted" : "text-mist/60";
  const stepBg = light ? "bg-card" : "bg-mist/10";
  return (
    <div className="flex flex-col gap-3">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name (optional)" aria-label="Customer name"
        className={`min-h-12 w-full rounded-2xl px-4 outline-none ${light ? "bg-card text-ink" : "bg-mist/10 text-mist placeholder:text-mist/40"}`} />
      {lines.length === 0 && <p className={`py-8 text-center text-sm ${muted}`}>Tap a drink to start an order.</p>}
      <ul className="flex flex-col gap-2">
        {lines.map((l, i) => (
          <li key={`${l.sizeId}-${l.addonIds.join()}`} className="line-in flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{l.name}</p>
              <p className={`truncate text-xs ${muted}`}>{[l.sizeName, ...l.addonNames].join(" · ")} · {formatPeso(l.unitPrice)}</p>
            </div>
            <div className={`flex h-10 items-center rounded-full ${stepBg}`}>
              <button type="button" onClick={() => setQty(i, l.qty - 1)} aria-label={`One less ${l.name}`} className="press flex h-10 w-10 items-center justify-center rounded-full"><MinusIcon className="h-4 w-4" /></button>
              <span key={l.qty} className="qty-roll w-6 text-center font-bold tabular-nums">{l.qty}</span>
              <button type="button" onClick={() => setQty(i, Math.min(30, l.qty + 1))} aria-label={`One more ${l.name}`} className="press flex h-10 w-10 items-center justify-center rounded-full"><PlusIcon className="h-4 w-4" /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewSheet({ lines, setQty, name, setName, onClose, onSaved, onError }: {
  lines: CartItem[]; setQty: (i: number, q: number) => void; name: string; setName: (s: string) => void;
  onClose: () => void; onSaved: (code: string, origin: { x: number; y: number } | null) => void; onError: (e: string) => void;
}) {
  const [pay, setPay] = useState<Pay>("cash");
  const [received, setReceived] = useState("");
  const [pending, start] = useTransition();
  const { cups, subtotal } = cartTotals(lines);
  let cash = 0, cashError: string | null = null;
  try { cash = received.trim() ? pesosToCentavos(received) : 0; } catch (e) { cashError = (e as Error).message; }
  const change = cash - subtotal;
  const ready = lines.length > 0 && (pay !== "cash" || (!cashError && cash >= subtotal));
  const quick = [subtotal, ...[10000, 20000, 50000, 100000].filter((v) => v > subtotal)].slice(0, 4);

  const confirm = (e: React.MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    start(async () => {
      const payment = pay === "later" ? null : { method: pay, amount: subtotal };
      const res = await saveWalkin({ lines: lines.map(({ sizeId, addonIds, qty }) => ({ sizeId, addonIds, qty })), customerName: name, payment });
      if ("error" in res) { haptic("error"); onError(res.error); return; }
      onSaved(res.code, origin);
    });
  };

  return (
    <BottomSheet title="Review order" onClose={onClose}
      footer={
        <button className="btn-primary w-full justify-between px-6" disabled={!ready || pending} onClick={confirm}>
          <span>{pending ? "Saving…" : "Confirm order"}</span><Peso value={subtotal} />
        </button>
      }>
      <div className="flex flex-col gap-5 px-5 pb-4">
        <div className="lg:hidden"><Ticket lines={lines} setQty={setQty} name={name} setName={setName} light /></div>
        <ul className="hidden flex-col gap-1 lg:flex">
          {lines.map((l) => (
            <li key={`${l.sizeId}-${l.addonIds.join()}`} className="flex justify-between gap-3 text-sm">
              <span>{l.qty} × {l.name} <span className="text-muted">({[l.sizeName, ...l.addonNames].join(", ")})</span></span>
              <Peso value={l.unitPrice * l.qty} />
            </li>
          ))}
          {name.trim() && <li className="mt-1 text-sm text-muted">For {name.trim()}</li>}
        </ul>
        <div className="flex items-center justify-between rounded-2xl bg-card px-4 py-3">
          <span className="text-muted">{cups} {cups === 1 ? "cup" : "cups"} · total</span>
          <Peso value={subtotal} className="text-xl font-bold" />
        </div>

        <div>
          <p className="label">Payment</p>
          <div className="grid grid-cols-3 gap-2">
            {PAY.map((p) => (
              <button key={p.id} type="button" aria-pressed={pay === p.id} onClick={() => setPay(p.id)}
                className={`chip press min-h-12 rounded-2xl px-2 text-sm font-semibold ${pay === p.id ? "bg-ink text-mist" : "bg-card text-ink"}`}>{p.label}</button>
            ))}
          </div>
        </div>

        {pay === "cash" && (
          <div key="cash" className="swap-in flex flex-col gap-2">
            <label className="label" htmlFor="received">Cash received</label>
            <input id="received" inputMode="decimal" value={received} onChange={(e) => setReceived(e.target.value)}
              placeholder={(subtotal / 100).toFixed(2)} className="field text-lg" />
            <div className="flex flex-wrap gap-2">
              {quick.map((v) => (
                <button key={v} type="button" onClick={() => setReceived((v / 100).toString())}
                  className="press rounded-full bg-card px-3 py-2 text-sm font-semibold">{v === subtotal ? "Exact" : formatPeso(v)}</button>
              ))}
            </div>
            {cashError && <p className="text-sm text-alert">{cashError}</p>}
            {!cashError && cash > 0 && (
              <p key={change} className={`swap-in rounded-2xl px-4 py-3 font-semibold ${change >= 0 ? "bg-mint" : "bg-blush"}`}>
                {change >= 0 ? <>Change: <Peso value={change} /></> : <>Short by <Peso value={-change} /></>}
              </p>
            )}
          </div>
        )}
        {pay === "gcash" && <p key="gcash" className="swap-in rounded-2xl bg-sky px-4 py-3 text-sm">Show the shop QR. Confirm once the customer&apos;s GCash shows <b>{formatPeso(subtotal)}</b> sent.</p>}
        {pay === "later" && <p key="later" className="swap-in rounded-2xl bg-peach px-4 py-3 text-sm">The order goes to the queue now. Collect <b>{formatPeso(subtotal)}</b> at hand-over.</p>}
      </div>
    </BottomSheet>
  );
}
