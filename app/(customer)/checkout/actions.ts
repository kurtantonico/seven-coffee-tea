"use server";

import { z } from "zod";
import { getCustomer } from "@/lib/customer";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { submitProof } from "@/lib/proof-server";
import { cupCount, isBulk, validateCups, validateDelivery, validatePickupTime } from "@/lib/rules";
import { routeFromCafe } from "@/lib/maps-server";
import { manilaInstant } from "@/lib/slots";

export type CheckoutResult = { error?: string; trackingToken?: string; redirectUrl?: string; code?: string };

const lineSchema = z.object({
  productId: z.string().uuid(), sizeId: z.string().uuid(), addonIds: z.array(z.string().uuid()).max(10),
  qty: z.number().int().min(1).max(30),
});

const inputSchema = z.object({
  fulfilment: z.enum(["pickup", "delivery"]),
  when: z.enum(["asap", "later"]),
  day: z.string().optional(),
  time: z.string().optional(),
  address: z.string().trim().max(300).optional(),
  addressDetails: z.string().trim().max(120).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  name: z.string().trim().min(1, "Enter your name.").max(80),
  phone: z.string().trim().regex(/^(09|\+639)\d{9}$/, "Enter a mobile number like 09171234567."),
  lines: z.array(lineSchema).min(1, "Add at least one drink."),
  payPath: z.enum(["qr", "gateway"]),
  payAmount: z.enum(["full", "min"]),
  reference: z.string().trim().max(40).optional(),
  privacy: z.literal("yes", { message: "Please tick the privacy notice to continue." }),
});

export async function placeOnlineOrder(_prev: CheckoutResult, form: FormData): Promise<CheckoutResult> {
  let lines: unknown;
  try {
    lines = JSON.parse(String(form.get("lines") ?? "[]"));
  } catch {
    return { error: "Your cart could not be read. Please add your drinks again." };
  }
  const parsed = inputSchema.safeParse({
    fulfilment: form.get("fulfilment"), when: form.get("when"), day: form.get("day") ?? undefined,
    time: form.get("time") ?? undefined, address: form.get("address") ?? undefined, name: form.get("name"),
    addressDetails: form.get("address_details") ?? undefined,
    lat: form.get("lat") || undefined, lng: form.get("lng") || undefined,
    phone: form.get("phone"), lines, payPath: form.get("payPath"), payAmount: form.get("payAmount") ?? "full",
    reference: form.get("reference") ?? undefined, privacy: form.get("privacy"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const p = parsed.data;

  // Friendly checks first; the database repeats every one of them.
  const cups = cupCount(p.lines);
  const cupError = validateCups(cups);
  if (cupError) return { error: cupError };
  if (p.fulfilment === "delivery" && (p.lat === undefined || p.lng === undefined)) {
    return { error: "Pick your address from the suggestions so we can find you on the map." };
  }
  if (p.fulfilment === "delivery" && !p.address) return { error: "Enter a delivery address." };
  if (p.fulfilment === "delivery") {
    const deliveryError = validateDelivery(p.when, isBulk(cups));
    if (deliveryError) return { error: deliveryError };
  }
  let pickupAt: Date | null = null;
  if (p.when === "later") {
    if (!p.day || !p.time) return { error: "Choose a day and time." };
    pickupAt = manilaInstant(p.day, p.time);
    const timeError = validatePickupTime(pickupAt, new Date(), isBulk(cups));
    if (timeError) return { error: timeError };
  } else if (isBulk(cups)) {
    return { error: "Bulk orders must be scheduled at least 2 hours ahead." };
  }
  const proof = form.get("proof");
  const file = proof instanceof File && proof.size > 0 ? proof : null;
  if (p.payPath === "qr" && !file) return { error: "Please attach a screenshot of your GCash payment." };

  // Road distance from the café, worked out here rather than trusted from the browser.
  const route = p.fulfilment === "delivery" ? await routeFromCafe({ lat: p.lat!, lng: p.lng! }) : null;
  const fullAddress = [p.addressDetails, p.address].filter(Boolean).join(", ");

  const db = createAdminSupabase();
  const { data, error } = await db.rpc("place_online_order", {
    p: {
      fulfilment: p.fulfilment,
      pickup_at: pickupAt?.toISOString() ?? "",
      address: p.fulfilment === "delivery" ? fullAddress : "",
      lat: p.fulfilment === "delivery" ? p.lat : null,
      lng: p.fulfilment === "delivery" ? p.lng : null,
      km: route ? Math.round(route.km * 100) / 100 : null,
      customer_name: p.name,
      customer_phone: p.phone,
      items: p.lines.map((l) => ({ size_id: l.sizeId, addon_ids: l.addonIds, qty: l.qty })),
    },
  });
  if (error) return { error: error.message };
  const order = data as { order_id: string; code: string; tracking_token: string; total: number; min_down: number };

  // Signed-in customer: the order joins their history, and details typed here for the
  // first time are saved so the next checkout is already filled in.
  const me = await getCustomer();
  if (me) {
    await db.rpc("link_order_to_customer", { p_order: order.order_id, p_customer: me.id });
    const address = p.fulfilment === "delivery" && p.address ? fullAddress : me.address;
    if (!me.phone || address !== me.address || !me.fullName) {
      const supabase = await createServerSupabase();
      await supabase.rpc("save_my_profile", { p_name: me.fullName || p.name, p_phone: me.phone || p.phone, p_address: address });
    }
  }
  const amount = p.payAmount === "min" ? order.min_down : order.total;

  if (p.payPath === "gateway") {
    const { startGatewayCheckout } = await import("@/lib/gateway-server");
    return { ...(await startGatewayCheckout(order.order_id, order.tracking_token, amount)), code: order.code };
  }

  const proofError = await submitProof({
    orderId: order.order_id, token: order.tracking_token, file, amount, reference: p.reference ?? "",
  });
  // The order exists either way; the tracking page lets the customer try the upload again.
  return proofError ? { trackingToken: order.tracking_token, code: order.code, error: proofError } : { trackingToken: order.tracking_token, code: order.code };
}
