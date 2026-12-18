import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { VerifyClient, type PendingProof } from "./VerifyClient";

export const metadata = { title: "Verify · Seven Coffee & Tea" };

export default async function VerifyPage() {
  await requireStaff(["cashier"]);
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("payments")
    .select("id, amount, reference, proof_path, created_at, orders(code, customer_name, customer_phone, total, amount_paid, fulfilment)")
    .eq("status", "pending").eq("path", "qr").order("created_at");
  const rows = data ?? [];
  const paths = rows.map((r) => r.proof_path).filter((p): p is string => !!p);
  const signed = paths.length ? (await supabase.storage.from("payment-proofs").createSignedUrls(paths, 60)).data ?? [] : [];
  const url = new Map(signed.map((s) => [s.path, s.signedUrl]));
  const proofs: PendingProof[] = rows.map((r) => {
    const o = (Array.isArray(r.orders) ? r.orders[0] : r.orders) as { code: string; customer_name: string; customer_phone: string; total: number; amount_paid: number; fulfilment: string };
    return {
      id: r.id, amount: r.amount, reference: r.reference, createdAt: r.created_at,
      image: r.proof_path ? url.get(r.proof_path) ?? null : null,
      code: o.code, customer: o.customer_name, phone: o.customer_phone, total: o.total, paid: o.amount_paid, fulfilment: o.fulfilment,
    };
  });
  return <VerifyClient proofs={proofs} />;
}
