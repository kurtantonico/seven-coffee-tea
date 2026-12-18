import { NextResponse } from "next/server";
import { searchPlaces } from "@/lib/maps-server";

/** GET /api/places?q=… → address suggestions (Photon, biased to the café's area). */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  try {
    return NextResponse.json(await searchPlaces(q), { headers: { "Cache-Control": "public, max-age=300" } });
  } catch {
    return NextResponse.json({ error: "Address search is busy. Try again in a moment." }, { status: 503 });
  }
}
