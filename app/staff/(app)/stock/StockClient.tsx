"use client";

import { useState, useTransition } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { PlusIcon } from "@/components/icons";
import { LiveRefresh } from "@/components/staff/LiveRefresh";
import { PageTitle } from "@/components/staff/PageTitle";
import { Stat } from "@/components/staff/Stat";
import { useToast } from "@/components/staff/Toast";
import { adjustStock, saveSupply } from "./actions";

export type SupplyRow = { id: string; name: string; unit: string; qty: number; low: number; target: number };

const level = (s: SupplyRow) => (s.qty <= s.low ? "low" : s.qty < s.target ? "mid" : "ok");
const TONE = { low: "bg-alert", mid: "bg-gold", ok: "bg-leaf" } as const;
const LABEL = { low: "Low", mid: "Below target", ok: "Good" } as const;
const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-PH") : n.toLocaleString("en-PH", { maximumFractionDigits: 2 }));

/** Supplies with their level. Everyone can read; the admin adjusts, records deliveries and edits levels. */
export function StockClient({ supplies, canEdit }: { supplies: SupplyRow[]; canEdit: boolean }) {
  const [sheet, setSheet] = useState<{ kind: "adjust" | "delivery" | "edit"; s?: SupplyRow } | null>(null);
  const [filter, setFilter] = useState<"all" | "low">("all");
  const counts = { low: supplies.filter((s) => level(s) === "low").length, mid: supplies.filter((s) => level(s) === "mid").length };
  const shown = filter === "low" ? supplies.filter((s) => level(s) !== "ok") : supplies;

  return (
    <div className="section-in">
      <LiveRefresh tables={["supplies"]} />
      <PageTitle title="Stock" sub={canEdit ? "Every change needs a reason and is kept in the audit log." : "Read only. Tell the admin when something runs low."}>
        {canEdit && <button className="btn-accent min-h-11" onClick={() => setSheet({ kind: "edit" })}><PlusIcon className="mr-1 h-4 w-4" />New supply</button>}
      </PageTitle>
      <div className="mb-5 grid grid-cols-3 gap-3">
        <Stat label="Supplies" value={supplies.length} tone="bg-card" />
        <Stat label="Low" value={counts.low} tone="bg-blush" delay={50} />
        <Stat label="Below target" value={counts.mid} tone="bg-olive" delay={100} />
      </div>
      <div className="mb-4 flex gap-2">
        {(["all", "low"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
            className={`chip press rounded-full px-4 py-2.5 text-sm font-semibold ${filter === f ? "bg-ink text-mist" : "bg-card"}`}>
            {f === "all" ? "All" : "Needs restock"}
          </button>
        ))}
      </div>
      <ul key={filter} className="grid gap-3 md:grid-cols-2">
        {shown.map((s, i) => {
          const l = level(s);
          const pct = Math.max(2, Math.min(100, (s.qty / Math.max(s.target, s.qty, 1)) * 100));
          return (
            <li key={s.id} className="tile-in rounded-[24px] bg-card p-4" style={{ "--d": `${Math.min(i, 12) * 30}ms` } as React.CSSProperties}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.name}</p>
                  <p className="text-sm text-muted">Low at {fmt(s.low)} · target {fmt(s.target)} {s.unit}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold tabular-nums">{fmt(s.qty)} <span className="text-sm font-medium text-muted">{s.unit}</span></p>
                  <p className={`text-xs font-semibold ${l === "low" ? "text-alert" : l === "mid" ? "text-gold" : "text-leaf"}`}>{LABEL[l]}</p>
                </div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/5">
                <div className={`bar-fill h-full rounded-full ${TONE[l]}`} style={{ width: `${pct}%`, "--d": `${120 + Math.min(i, 12) * 30}ms` } as React.CSSProperties} />
              </div>
              {canEdit && (
                <div className="mt-3 flex gap-2">
                  <button className="btn min-h-10 flex-1 bg-mist text-sm" onClick={() => setSheet({ kind: "delivery", s })}>Record delivery</button>
                  <button className="btn min-h-10 flex-1 bg-mist text-sm" onClick={() => setSheet({ kind: "adjust", s })}>Adjust</button>
                  <button className="btn min-h-10 bg-mist px-4 text-sm" onClick={() => setSheet({ kind: "edit", s })}>Edit</button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {sheet && (sheet.kind === "edit"
        ? <EditSheet s={sheet.s} onClose={() => setSheet(null)} />
        : <ChangeSheet s={sheet.s!} delivery={sheet.kind === "delivery"} onClose={() => setSheet(null)} />)}
    </div>
  );
}

function ChangeSheet({ s, delivery, onClose }: { s: SupplyRow; delivery: boolean; onClose: () => void }) {
  const [amount, setAmount] = useState("");
  const [sign, setSign] = useState<1 | -1>(delivery ? 1 : -1);
  const [reason, setReason] = useState(delivery ? "Delivery" : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const n = Number(amount);
  const delta = sign * n;
  const ok = amount.trim() !== "" && Number.isFinite(n) && n > 0 && reason.trim().length >= 3;
  return (
    <BottomSheet title={delivery ? `Delivery of ${s.name}` : `Adjust ${s.name}`} onClose={onClose}
      footer={(close) => (
        <button className="btn-primary w-full" disabled={!ok || pending} onClick={() => start(async () => {
          const err = await adjustStock(s.id, delta, reason.trim());
          if (err) { setError(err); return; }
          toast(`${s.name}: ${delta > 0 ? "+" : ""}${fmt(delta)} ${s.unit}`); close();
        })}>{pending ? "Saving…" : ok ? `Save · ${fmt(s.qty)} → ${fmt(s.qty + delta)} ${s.unit}` : "Save"}</button>
      )}>
      <div className="flex flex-col gap-3 px-5 pb-4">
        {!delivery && (
          <div className="grid grid-cols-2 gap-2">
            {([[-1, "Remove"], [1, "Add"]] as const).map(([v, l]) => (
              <button key={v} type="button" aria-pressed={sign === v} onClick={() => setSign(v)}
                className={`chip press min-h-12 rounded-2xl font-semibold ${sign === v ? "bg-ink text-mist" : "bg-card"}`}>{l}</button>
            ))}
          </div>
        )}
        <label><span className="label">Amount ({s.unit})</span>
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="field text-lg" autoFocus /></label>
        <label><span className="label">Reason</span>
          <input value={reason} onChange={(e) => setReason(e.target.value)} className="field" placeholder={delivery ? "Delivery" : "Spilled, count correction…"} /></label>
        {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}

function EditSheet({ s, onClose }: { s?: SupplyRow; onClose: () => void }) {
  const [f, setF] = useState({ name: s?.name ?? "", unit: s?.unit ?? "g", low: String(s?.low ?? 0), target: String(s?.target ?? 0) });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <BottomSheet title={s ? `Edit ${s.name}` : "New supply"} onClose={onClose}
      footer={(close) => (
        <button className="btn-primary w-full" disabled={pending} onClick={() => start(async () => {
          const err = await saveSupply({ id: s?.id, name: f.name, unit: f.unit, low_level: Number(f.low), target_level: Number(f.target) });
          if (err) { setError(err); return; }
          toast(s ? "Supply saved" : "Supply added"); close();
        })}>{pending ? "Saving…" : "Save"}</button>
      )}>
      <div className="grid grid-cols-2 gap-3 px-5 pb-4">
        <label className="col-span-2"><span className="label">Name</span><input value={f.name} onChange={set("name")} className="field" /></label>
        <label className="col-span-2"><span className="label">Unit</span><input value={f.unit} onChange={set("unit")} className="field" placeholder="g, ml, pcs" /></label>
        <label><span className="label">Low at</span><input inputMode="decimal" value={f.low} onChange={set("low")} className="field" /></label>
        <label><span className="label">Target</span><input inputMode="decimal" value={f.target} onChange={set("target")} className="field" /></label>
        {!s && <p className="col-span-2 text-xs text-muted">New supplies start at 0. Record a delivery to add stock.</p>}
        {error && <p role="alert" className="col-span-2 text-sm font-medium text-alert">{error}</p>}
      </div>
    </BottomSheet>
  );
}
