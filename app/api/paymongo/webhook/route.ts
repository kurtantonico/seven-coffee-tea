import { NextResponse } from "next/server";
import { verifySignature } from "@/lib/paymongo";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const raw = await req.text();
  const ok = verifySignature(raw, req.headers.get("paymongo-signature") ?? "", process.env.PAYMONGO_WEBHOOK_SECRET ?? "");
  if (!ok) return NextResponse.json({ error: "Bad signature" }, { status: 401 });

  const event = JSON.parse(raw)?.data?.attributes;
  if (event?.type !== "checkout_session.payment.paid") return NextResponse.json({ ignored: true });

  const session = event.data;
  const paid = (session?.attributes?.payments ?? []).find((p: { attributes?: { status?: string } }) => p.attributes?.status === "paid");
  const amount = paid?.attributes?.amount ?? 0;
  const { error } = await createAdminSupabase().rpc("mark_gateway_paid", { p_gateway_ref: session?.id, p_amount: amount });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ received: true });
}
