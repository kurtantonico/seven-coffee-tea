import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.paymongo.com/v1";

/** Only PayMongo test keys are ever used; live keys are refused. */
export function gatewayEnabled(): boolean {
  return (process.env.PAYMONGO_SECRET_KEY ?? "").startsWith("sk_test_");
}

function authHeader() {
  return "Basic " + Buffer.from(`${process.env.PAYMONGO_SECRET_KEY}:`).toString("base64");
}

export async function createCheckout(order: { id: string; code: string; amount: number; token: string }) {
  if (!gatewayEnabled()) throw new Error("Online GCash payment is not available right now.");
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const res = await fetch(`${API}/checkout_sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: authHeader() },
    body: JSON.stringify({
      data: {
        attributes: {
          payment_method_types: ["gcash"],
          line_items: [{ name: `Seven Coffee & Tea order ${order.code}`, amount: order.amount, currency: "PHP", quantity: 1 }],
          description: `Order ${order.code}`,
          success_url: `${site}/track/${order.token}?paid=1`,
          cancel_url: `${site}/track/${order.token}`,
          metadata: { order_id: order.id },
          send_email_receipt: false,
          show_line_items: true,
        },
      },
    }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.errors?.[0]?.detail ?? "Could not start the GCash payment.");
  return { checkoutId: json.data.id as string, url: json.data.attributes.checkout_url as string };
}

/** Returns the paid amount (centavos) if the checkout session has a paid payment, else null. */
export async function checkoutPaidAmount(checkoutId: string): Promise<number | null> {
  if (!gatewayEnabled()) return null;
  const res = await fetch(`${API}/checkout_sessions/${encodeURIComponent(checkoutId)}`, {
    headers: { Authorization: authHeader() }, cache: "no-store",
  });
  if (!res.ok) return null;
  const json = await res.json();
  const paid = (json.data?.attributes?.payments ?? []).find((p: { attributes?: { status?: string } }) => p.attributes?.status === "paid");
  return paid ? paid.attributes.amount : null;
}

/** PayMongo signs webhooks as `t=<ts>,te=<test sig>,li=<live sig>` over `${t}.${body}`. */
export function verifySignature(rawBody: string, header: string, secret: string): boolean {
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=", 2) as [string, string]));
  const t = parts.t, sig = parts.te || parts.li;
  if (!t || !sig || !secret) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest();
  let given: Buffer;
  try { given = Buffer.from(sig, "hex"); } catch { return false; }
  return given.length === expected.length && timingSafeEqual(given, expected);
}
