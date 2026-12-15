// Uploads supabase/menu-images/*.webp to the public `menu-images` bucket at products/<file>.
// Re-running replaces them. Usage: node scripts/upload-menu-images.mjs
import { readdir, readFile } from "node:fs/promises";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local", quiet: true });
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const dir = "supabase/menu-images";
for (const f of (await readdir(dir)).filter((f) => f.endsWith(".webp"))) {
  const { error } = await db.storage.from("menu-images").upload(`products/${f}`, await readFile(`${dir}/${f}`), {
    contentType: "image/webp", upsert: true, cacheControl: "31536000",
  });
  console.log(error ? `✗ ${f}: ${error.message}` : `✓ products/${f}`);
  if (error) process.exitCode = 1;
}
