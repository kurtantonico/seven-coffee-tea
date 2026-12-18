import "server-only";
import { estimateArrival, trainEta, type Eta, type EtaModel, type EtaSample } from "./eta";
import { createAdminSupabase } from "./supabase/admin";
import type { Fulfilment, OrderStatus } from "./types";

const TTL = 10 * 60_000;
let cached: { model: EtaModel; at: number } | null = null;

const d = (s: string | null) => (s ? new Date(s) : null);

/** The ETA model, retrained from the last 90 days of orders at most every 10 minutes per server. */
export async function getEtaModel(): Promise<EtaModel> {
  if (cached && Date.now() - cached.at < TTL) return cached.model;
  const { data, error } = await createAdminSupabase().rpc("eta_history", { p_days: 90 });
  const rows = (error ? [] : data ?? []) as {
    fulfilment: Fulfilment; received_at: string; ready_at: string | null; out_at: string | null; delivered_at: string | null;
    cups: number; lines: number; addons: number; queue_cups: number; km: number | null;
  }[];
  const samples: EtaSample[] = rows.map((r) => ({
    fulfilment: r.fulfilment, cups: r.cups, lines: r.lines, addons: r.addons, queueCups: r.queue_cups, km: r.km == null ? null : Number(r.km),
    at: new Date(r.received_at), receivedAt: d(r.received_at), readyAt: d(r.ready_at), outAt: d(r.out_at), deliveredAt: d(r.delivered_at),
  }));
  const model = trainEta(samples);
  if (!error) cached = { model, at: Date.now() };
  return model;
}

/** Cups waiting at the bar right now (received or being made), optionally only those ahead of an order. */
export async function queueCups(before?: { id: string; receivedAt: Date | null }): Promise<number> {
  const { data } = await createAdminSupabase().from("orders")
    .select("id, created_at, order_items(qty)").in("status", ["received", "preparing"]);
  return (data ?? [])
    .filter((o) => !before || (o.id !== before.id && (!before.receivedAt || new Date(o.created_at) < before.receivedAt)))
    .reduce((s, o) => s + o.order_items.reduce((t: number, i: { qty: number }) => t + i.qty, 0), 0);
}

/** When each stage of an order started, from the audit log. */
async function stageTimes(orderId: string) {
  const { data } = await createAdminSupabase().from("audit_log").select("at, new")
    .eq("table_name", "orders").eq("row_id", orderId).eq("action", "update").order("at");
  const first = (status: string) => {
    const hit = (data ?? []).find((r) => (r.new as { status?: string } | null)?.status === status);
    return hit ? new Date(hit.at) : null;
  };
  return { receivedAt: first("received"), readyAt: first("ready"), outAt: first("out_for_delivery") };
}

export type EtaView = { at: string; earliest: string; latest: string; minutes: number; trainedOn: number };

export function toView(e: Eta, model: EtaModel): EtaView {
  return { at: e.at.toISOString(), earliest: e.earliest.toISOString(), latest: e.latest.toISOString(), minutes: e.minutes, trainedOn: model.trainedOn };
}

/** The live arrival estimate for one delivery order (null when it does not apply). */
export async function etaForOrder(o: {
  id: string; status: OrderStatus; fulfilment: Fulfilment; items: { qty: number; addons: string[] }[]; km?: number | null;
}): Promise<EtaView | null> {
  if (o.fulfilment !== "delivery" || !["received", "preparing", "ready", "out_for_delivery"].includes(o.status)) return null;
  const [model, times] = await Promise.all([getEtaModel(), stageTimes(o.id)]);
  const ahead = await queueCups({ id: o.id, receivedAt: times.receivedAt });
  const e = estimateArrival({
    fulfilment: o.fulfilment, status: o.status, cups: o.items.reduce((s, i) => s + i.qty, 0), lines: o.items.length,
    addons: o.items.reduce((s, i) => s + i.addons.length * i.qty, 0), queueCups: ahead, km: o.km, ...times,
  }, model, new Date());
  return e ? toView(e, model) : null;
}
