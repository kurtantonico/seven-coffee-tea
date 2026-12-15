import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabase } from "@/lib/supabase/admin";

const body = z.object({ tokens: z.array(z.string().regex(/^[A-Za-z0-9_-]{16,64}$/)).max(50) });

/** A guest's order history, from the tracking tokens saved on their phone. */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.tokens.length === 0) return NextResponse.json([]);
  const { data, error } = await createAdminSupabase().rpc("orders_by_tokens", { p_tokens: parsed.data.tokens });
  if (error) return NextResponse.json({ error: "Could not load your orders." }, { status: 500 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
