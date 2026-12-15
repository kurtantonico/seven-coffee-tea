import "server-only";
import { randomUUID } from "node:crypto";
import { createAdminSupabase } from "./supabase/admin";
import { imageExtension, validateProofFile } from "./proof";

/** Uploads a GCash screenshot and records it against the order. Returns an error message or null. */
export async function submitProof(opts: {
  orderId: string; token: string; file: File | null; amount: number; reference: string;
}): Promise<string | null> {
  const bad = validateProofFile(opts.file);
  if (bad) return bad;
  const file = opts.file!;
  const db = createAdminSupabase();
  const path = `${opts.orderId}/${randomUUID()}.${imageExtension(file.type)}`;
  const up = await db.storage.from("payment-proofs").upload(path, file, { contentType: file.type });
  if (up.error) return "We couldn't upload your screenshot. Please try again.";
  const { error } = await db.rpc("submit_qr_proof", {
    p_token: opts.token, p_amount: opts.amount, p_reference: opts.reference, p_proof_path: path,
  });
  if (error) {
    await db.storage.from("payment-proofs").remove([path]);
    return error.message;
  }
  return null;
}
