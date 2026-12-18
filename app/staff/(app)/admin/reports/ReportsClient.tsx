"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PlusIcon } from "@/components/icons";
import { Peso } from "@/components/Peso";
import { PageTitle } from "@/components/staff/PageTitle";
import { Stat } from "@/components/staff/Stat";
import { useToast } from "@/components/staff/Toast";
import { formatPeso } from "@/lib/money";
import { addExpense, saveReconciliation } from "./actions";

export type Summary = {
  orders: number; cups: number; cancelled: number; gross: number; expenses_total: number; net: number;
  by_method: { cash: number; gcash_shop: number; gcash_gateway: number; card: number };
};
type Recon = { recorded: number; actual: number; difference: number; note: string } | null;

const LONG = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "long", month: "long", day: "numeric", year: "numeric" });
const METHODS = [
  { key: "cash", label: "Cash", tone: "bg-leaf" },
  { key: "gcash_shop", label: "GCash (shop QR / counter)", tone: "bg-sky" },
  { key: "gcash_gateway", label: "GCash (PayMongo)", tone: "bg-lavender" },
  { key: "card", label: "Card", tone: "bg-peach" },
] as const;

function shift(day: string, by: number) {
  const d = new Date(`${day}T12:00:00+08:00`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

/** Daily summary for a Manila day: sales by method, expenses, net and the GCash check. */
export type EtaSummary = { trainedOn: number; prepSamples: number; prep2: number; handoff: number; travel: number; perKm: number; travelSpread: number } | null;

export function ReportsClient({ day, today, summary, expenses, recon, eta }: {
  day: string; today: string; summary: Summary; expenses: { id: string; purpose: string; amount: number }[]; recon: Recon; eta: EtaSummary;
}) {
  const router = useRouter();
  const go = (d: string) => router.push(`/staff/admin/reports${d === today ? "" : `?day=${d}`}`);
  const max = Math.max(1, ...METHODS.map((m) => summary.by_method[m.key]));

  return (
    <div className="section-in">
      <PageTitle title="Reports" sub={LONG.format(new Date(`${day}T12:00:00+08:00`))}>
        <div className="flex items-center gap-1 rounded-full bg-card p-1">
          <button className="press flex h-10 w-10 items-center justify-center rounded-full bg-mist" aria-label="Previous day" onClick={() => go(shift(day, -1))}>‹</button>
          <input type="date" value={day} max={today} onChange={(e) => e.target.value && go(e.target.value)} aria-label="Day"
            className="h-10 rounded-full bg-transparent px-2 text-sm font-semibold outline-none" />
          <button className="press flex h-10 w-10 items-center justify-center rounded-full bg-mist disabled:opacity-30" aria-label="Next day" disabled={day >= today} onClick={() => go(shift(day, 1))}>›</button>
        </div>
        {day !== today && <button className="btn-ghost min-h-11" onClick={() => go(today)}>Today</button>}
      </PageTitle>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales" value={summary.gross} peso tone="bg-peach" />
        <Stat label="Expenses" value={summary.expenses_total} peso tone="bg-blush" delay={50} />
        <Stat label="Net" value={summary.net} peso tone="bg-mint" delay={100} />
        <Stat label="Orders" value={summary.orders} tone="bg-sky" delay={150}
          sub={`${summary.cups} cups${summary.cancelled ? ` · ${summary.cancelled} cancelled` : ""}`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="tile-in rounded-[28px] bg-card p-5" style={{ "--d": "180ms" } as React.CSSProperties}>
          <h2 className="mb-4 text-xl">Sales by payment</h2>
          <ul className="flex flex-col gap-4">
            {METHODS.map((m, i) => (
              <li key={m.key}>
                <div className="mb-1.5 flex justify-between text-sm"><span>{m.label}</span><Peso value={summary.by_method[m.key]} className="font-semibold" /></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-ink/5">
                  <div className={`bar-fill h-full rounded-full ${m.tone}`} style={{ width: `${(summary.by_method[m.key] / max) * 100}%`, "--d": `${260 + i * 60}ms` } as React.CSSProperties} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <Reconcile day={day} recorded={summary.by_method.gcash_shop} recon={recon} />
        <Expenses day={day} expenses={expenses} />
        {eta && (
          <section className="tile-in rounded-[28px] bg-lavender p-5 lg:col-span-2" style={{ "--d": "360ms" } as React.CSSProperties}>
            <h2 className="text-xl">Delivery arrival estimates</h2>
            <p className="mt-1 text-sm text-ink/70">
              Customers see an arrival range for delivery orders. It adds up preparation, hand-off to the rider and the ride,
              each learned from this shop&apos;s finished orders ({eta.prepSamples} for preparation, {eta.trainedOn} deliveries).
              {eta.trainedOn < 10 && " With fewer than 10 deliveries it leans on starting guesses."}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Stat label="Make 2 cups" value={`${eta.prep2} min`} tone="bg-mist" />
              <Stat label="Hand-off" value={`${eta.handoff} min`} tone="bg-mist" delay={50} />
              <Stat label="Ride (2.5 km)" value={`${eta.travel} min`} sub={`${eta.perKm} min per km · ± ${eta.travelSpread} min`} tone="bg-mist" delay={100} />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function Reconcile({ day, recorded, recon }: { day: string; recorded: number; recon: Recon }) {
  const [actual, setActual] = useState(recon ? (recon.actual / 100).toString() : "");
  const [note, setNote] = useState(recon?.note ?? "");
  const [result, setResult] = useState(recon);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <section className="tile-in rounded-[28px] bg-card p-5" style={{ "--d": "240ms" } as React.CSSProperties}>
      <h2 className="text-xl">GCash check</h2>
      <p className="mb-4 mt-1 text-sm text-muted">Compare the shop&apos;s GCash app with what was recorded: <b className="text-ink">{formatPeso(recorded)}</b>. PayMongo payments are not included.</p>
      <form className="flex flex-col gap-3" onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveReconciliation(day, actual, note);
          if ("error" in r) { toast(r.error, "error"); return; }
          setResult({ ...r, note });
          toast(r.difference === 0 ? "GCash matches" : "Saved — there is a difference");
        });
      }}>
        <div className="flex gap-2">
          <input inputMode="decimal" value={actual} onChange={(e) => setActual(e.target.value)} placeholder="Total in the GCash app" aria-label="Actual GCash total" className="field bg-mist" />
          <button className="btn-accent shrink-0" disabled={pending || !actual.trim()}>{pending ? "…" : "Check"}</button>
        </div>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" aria-label="Note" className="field bg-mist" />
      </form>
      {result && (
        <p key={result.difference} className={`swap-in mt-4 rounded-2xl px-4 py-3 font-semibold ${result.difference === 0 ? "bg-mint" : "bg-alert text-mist"}`}>
          {result.difference === 0 ? "Matches what was recorded." : <>Difference: {result.difference > 0 ? "+" : "−"}{formatPeso(Math.abs(result.difference))} (app {formatPeso(result.actual)} vs recorded {formatPeso(result.recorded)})</>}
        </p>
      )}
    </section>
  );
}

function Expenses({ day, expenses }: { day: string; expenses: { id: string; purpose: string; amount: number }[] }) {
  const [purpose, setPurpose] = useState("");
  const [amount, setAmount] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <section className="tile-in rounded-[28px] bg-card p-5 lg:col-span-2" style={{ "--d": "300ms" } as React.CSSProperties}>
      <h2 className="mb-4 text-xl">Expenses</h2>
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const err = await addExpense(day, purpose, amount);
          if (err) { toast(err, "error"); return; }
          setPurpose(""); setAmount(""); toast("Expense added");
        });
      }}>
        <input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="What for (ice, milk, cups…)" aria-label="Purpose" className="field flex-1 bg-mist" />
        <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" aria-label="Amount" className="field bg-mist sm:w-40" />
        <button className="btn-accent" disabled={pending || !purpose.trim() || !amount.trim()}><PlusIcon className="mr-1 h-4 w-4" />Add</button>
      </form>
      {expenses.length === 0 ? <p className="mt-4 text-sm text-muted">No expenses for this day.</p> : (
        <ul className="mt-4 divide-y divide-ink/5">
          {expenses.map((x) => (
            <li key={x.id} className="line-in flex justify-between py-2.5"><span>{x.purpose}</span><Peso value={x.amount} className="font-semibold" /></li>
          ))}
        </ul>
      )}
    </section>
  );
}
