import { NextResponse } from "next/server";
import { startGatewayCheckout } from "@/lib/gateway-server";
import { gatewayEnabled } from "@/lib/paymongo";
import { getTrackedOrder } from "@/lib/tracking";

/** Restart online GCash payment for an unpaid order (e.g. after "Back to merchant"). */
export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const order = await getTrackedOrder(token);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status !== "awaiting_payment") return NextResponse.json({ error: "This order is not waiting for payment." }, { status: 409 });
  if (!gatewayEnabled()) return NextResponse.json({ error: "Online GCash payment is not available right now." }, { status: 503 });
  const { amount } = await req.json().catch(() => ({ amount: "full" }));
  const r = await startGatewayCheckout(order.orderId, token, amount === "min" ? order.minDown : order.balance);
  if (r.error || !r.redirectUrl) return NextResponse.json({ error: r.error ?? "Could not start the GCash payment." }, { status: 400 });
  return NextResponse.json({ redirectUrl: r.redirectUrl });
}
