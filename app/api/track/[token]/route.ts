import { NextResponse } from "next/server";
import { getTrackedOrder, publicView } from "@/lib/tracking";
import { submitProof } from "@/lib/proof-server";

export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const order = await getTrackedOrder(token);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  return NextResponse.json(publicView(order), { headers: { "Cache-Control": "no-store" } });
}

/** Re-upload a GCash screenshot after a rejection. */
export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const order = await getTrackedOrder(token);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status !== "awaiting_payment") return NextResponse.json({ error: "This order is not waiting for payment." }, { status: 409 });
  const form = await req.formData();
  const proof = form.get("proof");
  const amount = form.get("amount") === "min" ? order.minDown : order.balance;
  const error = await submitProof({
    orderId: order.orderId, token, file: proof instanceof File ? proof : null, amount,
    reference: String(form.get("reference") ?? ""),
  });
  if (error) return NextResponse.json({ error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
