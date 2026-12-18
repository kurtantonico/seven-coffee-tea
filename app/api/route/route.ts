import { NextResponse } from "next/server";
import { routeFromCafe } from "@/lib/maps-server";

/** GET /api/route?lat=…&lng=… → road distance, minutes and line from the café. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat")), lng = Number(sp.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "Bad location." }, { status: 400 });
  }
  return NextResponse.json(await routeFromCafe({ lat, lng }));
}
