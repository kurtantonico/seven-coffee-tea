import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Service-role client. Server only: used for customer orders, uploads and staff accounts. */
export function createAdminSupabase() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
