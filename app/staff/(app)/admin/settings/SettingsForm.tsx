"use client";

/* eslint-disable @next/next/no-img-element */
import { useActionState, useEffect, useState } from "react";
import { QrIcon } from "@/components/icons";
import { PageTitle } from "@/components/staff/PageTitle";
import { useToast } from "@/components/staff/Toast";
import { saveSettings, type SettingsState } from "./actions";

export function SettingsForm({ deliveryFee, serviceArea, gcashName, idleMinutes, qrUrl, bulkLead, minDown, maxKm }: {
  maxKm: number; deliveryFee: number; serviceArea: string; gcashName: string; idleMinutes: number; qrUrl: string | null; bulkLead: number; minDown: number;
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettings, {});
  const [preview, setPreview] = useState<string | null>(null);
  const toast = useToast();
  useEffect(() => { if (state.ok) toast("Settings saved"); else if (state.error) toast(state.error, "error"); }, [state, toast]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const shown = preview ?? qrUrl;
  return (
    <form action={action} className="section-in">
      <PageTitle title="Settings" sub="Delivery, GCash and the staff idle logout." />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="tile-in flex flex-col gap-3 rounded-[28px] bg-card p-5">
          <h2 className="text-xl">Delivery</h2>
          <label><span className="label">Delivery fee (₱)</span><input name="delivery_fee" inputMode="decimal" defaultValue={(deliveryFee / 100).toString()} className="field bg-mist" /></label>
          <label><span className="label">Delivery radius (km from the shop)</span><input name="delivery_max_km" type="number" step="0.5" min={0.5} max={30} defaultValue={maxKm} className="field bg-mist" /></label>
          <label><span className="label">Service area (what customers read)</span><input name="service_area" defaultValue={serviceArea} className="field bg-mist" /></label>
          <h2 className="mt-3 text-xl">Staff screens</h2>
          <label><span className="label">Log out after (minutes idle)</span><input name="idle_minutes" type="number" min={1} max={60} defaultValue={idleMinutes} className="field bg-mist" /></label>
          <p className="text-xs text-muted">Bulk orders: {bulkLead} h ahead, at least {minDown}% down (fixed by the shop&apos;s rules).</p>
        </section>
        <section className="tile-in flex flex-col gap-3 rounded-[28px] bg-card p-5" style={{ "--d": "60ms" } as React.CSSProperties}>
          <h2 className="text-xl">GCash</h2>
          <label><span className="label">Account name customers see</span><input name="gcash_name" defaultValue={gcashName} className="field bg-mist" /></label>
          <span className="label">Shop QR code</span>
          <label className="press flex cursor-pointer items-center gap-4 rounded-2xl bg-mist p-3">
            <span className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface">
              {shown ? <img key={shown} src={shown} alt="GCash QR" className="swap-in h-full w-full object-contain" /> : <QrIcon className="h-10 w-10 text-muted" />}
            </span>
            <span className="text-sm"><b>{shown ? "Replace QR image" : "Upload QR image"}</b><span className="block text-muted">JPG, PNG or WEBP, up to 5 MB. Shown at checkout.</span></span>
            <input type="file" name="gcash_qr" accept="image/jpeg,image/png,image/webp" className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; setPreview(f ? URL.createObjectURL(f) : null); }} />
          </label>
        </section>
      </div>
      <div className="sticky bottom-4 mt-5 flex justify-end">
        <button className="btn-primary min-w-48 shadow-xl" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
      </div>
    </form>
  );
}
