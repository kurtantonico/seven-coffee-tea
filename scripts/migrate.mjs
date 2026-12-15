// Applies supabase/migrations/*.sql in order, recording each in public.schema_migrations.
// Usage: node scripts/migrate.mjs [--seed]
import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local", quiet: true });
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is empty in .env.local (Supabase dashboard → Connect → Session pooler).");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { ssl: "require", max: 1, onnotice: () => {} });
const dir = path.resolve("supabase/migrations");

try {
  await sql`create table if not exists public.schema_migrations (name text primary key, applied_at timestamptz default now())`;
  const done = new Set((await sql`select name from public.schema_migrations`).map((r) => r.name));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  let applied = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    const body = fs.readFileSync(path.join(dir, file), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(body);
      await tx`insert into public.schema_migrations (name) values (${file})`;
    });
    console.log(`applied ${file}`);
    applied++;
  }
  console.log(`${applied} migrations applied`);
  if (process.argv.includes("--seed")) {
    await sql.unsafe(fs.readFileSync("supabase/seed.sql", "utf8"));
    console.log("seed applied");
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
