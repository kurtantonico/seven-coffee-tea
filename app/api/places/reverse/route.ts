import { NextResponse } from "next/server";
import { reversePlace } from "@/lib/maps-server";

/** GET /api/places/reverse?lat=…&lng=… → the address at a pin. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat")), lng = Number(sp.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "Bad location." }, { status: 400 });
  }
  return NextResponse.json(await reversePlace({ lat, lng }));
}
