import "server-only";
import { randomUUID } from "node:crypto";
import { imageExtension, validateProofFile } from "./proof";
import { createAdminSupabase } from "./supabase/admin";

/** Uploads a drink photo or the GCash QR to the public `menu-images` bucket. Returns the path or an error. */
export async function uploadMenuImage(file: File | null, folder: "drinks" | "shop"): Promise<{ path: string } | { error: string }> {
  const bad = validateProofFile(file);
  if (bad) return { error: bad.replace("a screenshot of your GCash payment", "an image") };
  const path = `${folder}/${randomUUID()}.${imageExtension(file!.type)}`;
  const { error } = await createAdminSupabase().storage.from("menu-images").upload(path, file!, { contentType: file!.type });
  return error ? { error: "Could not upload the image. Try again." } : { path };
}
