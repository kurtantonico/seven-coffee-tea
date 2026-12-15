// Creates (or updates) a staff account. Usage:
//   node scripts/create-admin.mjs <username> "<display name>" <6-digit PIN> [role=admin]
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

config({ path: ".env.local", quiet: true });
const [username, displayName, pin, role = "admin"] = process.argv.slice(2);
if (!username || !displayName || !/^\d{6}$/.test(pin ?? "") || !["admin", "cashier", "barista"].includes(role)) {
  console.error('Usage: node scripts/create-admin.mjs <username> "<display name>" <6-digit PIN> [admin|cashier|barista]');
  process.exit(1);
}
const email = `${username.toLowerCase()}@staff.local`;
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const sql = postgres(process.env.DATABASE_URL, { ssl: "require", max: 1 });
try {
  const created = await supabase.auth.admin.createUser({ email, password: pin, email_confirm: true });
  let id = created.data.user?.id;
  if (!id) {
    [{ id }] = await sql`select id from auth.users where email = ${email}`;
    await supabase.auth.admin.updateUserById(id, { password: pin });
  }
  await sql`insert into public.staff_profiles (id, username, display_name, role, active)
            values (${id}, ${username.toLowerCase()}, ${displayName}, ${role}, true)
            on conflict (id) do update set display_name = excluded.display_name, role = excluded.role, active = true`;
  console.log(`Staff account ready: ${username.toLowerCase()} (${role})`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
