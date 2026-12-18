import "server-only";
import { CAFE, haversineKm, METRO_MANILA_BBOX, placeLabel, roadKmFallback, type LatLng, type PhotonProps, type Place, type RouteInfo } from "./geo";

/**
 * Address search and routing without a paid API key:
 * - Photon (photon.komoot.io, OpenStreetMap data) for autosuggest and reverse lookup,
 * - OSRM (router.project-osrm.org) for the road route from the café.
 * Both are free public services with fair-use limits, so answers are cached and every call
 * has a short timeout and a fallback. For production, point PHOTON_URL / OSRM_URL at a paid
 * or self-hosted instance.
 */
const PHOTON = process.env.PHOTON_URL ?? "https://photon.komoot.io";
const OSRM = process.env.OSRM_URL ?? "https://router.project-osrm.org";
const HEADERS = { "User-Agent": "seven-coffee-tea-ordering/0.1 (prototype)", Accept: "application/json" };

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return value;
}

async function getJson(url: string, ms = 4000): Promise<unknown> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(ms), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

type Feature = { geometry: { coordinates: [number, number] }; properties: PhotonProps & { countrycode?: string; osm_id?: number } };

function toPlaces(features: Feature[]): Place[] {
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of features) {
    if (f.properties.countrycode && f.properties.countrycode !== "PH") continue;
    const [lng, lat] = f.geometry.coordinates;
    const label = placeLabel(f.properties);
    const key = `${label.title}|${label.subtitle}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ lat, lng, ...label });
  }
  return out;
}

/** Suggestions for what the customer is typing, nearest to the café first. */
export async function searchPlaces(q: string): Promise<Place[]> {
  const query = q.trim().slice(0, 120);
  if (query.length < 3) return [];
  return cached(`s:${query.toLowerCase()}`, 3600_000, async () => {
    const url = new URL("/api/", PHOTON);
    url.searchParams.set("q", query);
    url.searchParams.set("lat", String(CAFE.lat));
    url.searchParams.set("lon", String(CAFE.lng));
    url.searchParams.set("bbox", METRO_MANILA_BBOX.join(","));
    url.searchParams.set("limit", "8");
    url.searchParams.set("lang", "en");
    const data = (await getJson(url.toString())) as { features: Feature[] };
    return toPlaces(data.features).slice(0, 6);
  });
}

/** The address at a dropped pin or the phone's location. */
export async function reversePlace(at: LatLng): Promise<Place> {
  const key = `r:${at.lat.toFixed(5)},${at.lng.toFixed(5)}`;
  return cached(key, 3600_000, async () => {
    try {
      const data = (await getJson(`${PHOTON}/reverse?lat=${at.lat}&lon=${at.lng}&lang=en&limit=1`)) as { features: Feature[] };
      const [p] = toPlaces(data.features);
      return p ? { ...p, lat: at.lat, lng: at.lng } : { ...at, title: "Pinned location", subtitle: `${at.lat.toFixed(5)}, ${at.lng.toFixed(5)}` };
    } catch {
      return { ...at, title: "Pinned location", subtitle: `${at.lat.toFixed(5)}, ${at.lng.toFixed(5)}` };
    }
  });
}

/** Road route from the café. Falls back to 1.4× the straight line at city speed if routing is down. */
export async function routeFromCafe(to: LatLng): Promise<RouteInfo> {
  const key = `o:${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
  return cached(key, 6 * 3600_000, async () => {
    try {
      const data = (await getJson(`${OSRM}/route/v1/driving/${CAFE.lng},${CAFE.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`, 5000)) as {
        code: string; routes: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
      };
      const r = data.routes?.[0];
      if (data.code !== "Ok" || !r) throw new Error("no route");
      return { km: r.distance / 1000, minutes: r.duration / 60, line: r.geometry.coordinates, estimated: false };
    } catch {
      const km = roadKmFallback(haversineKm(CAFE, to));
      return { km, minutes: (km / 20) * 60, line: null, estimated: true };
    }
  });
}
