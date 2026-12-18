/** Map helpers shared by checkout, the server routes and the ETA model. */

export type LatLng = { lat: number; lng: number };

/** Seven Coffee & Tea: Unit 7, Aurora Plaza, 936 Aurora Blvd, Project 4, Quezon City 1109 (OpenStreetMap). */
export const CAFE: LatLng & { name: string; address: string } = {
  lat: 14.62639, lng: 121.061,
  name: "Seven Coffee & Tea",
  address: "Unit 7, Aurora Plaza, 936 Aurora Blvd, Project 4, Quezon City",
};

/** Metro Manila, for biasing and limiting address search: [west, south, east, north]. */
export const METRO_MANILA_BBOX = [120.9, 14.35, 121.2, 14.8] as const;

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** City streets are rarely straight: road distance is about 1.4× the straight line. */
export const roadKmFallback = (straightKm: number) => straightKm * 1.4;

export type PhotonProps = {
  name?: string; housenumber?: string; street?: string; locality?: string; district?: string; city?: string; state?: string; postcode?: string;
};

/** "Aurora Plaza" / "936 Aurora Boulevard, Project 4, Quezon City", from a Photon result. */
export function placeLabel(p: PhotonProps): { title: string; subtitle: string } {
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  const area = [p.locality ?? p.district, p.city].filter(Boolean);
  if (p.name) return { title: p.name, subtitle: [street, ...area].filter(Boolean).join(", ") };
  return { title: street || area[0] || "Pinned location", subtitle: (street ? area : area.slice(1)).join(", ") };
}

export type Place = LatLng & { title: string; subtitle: string };
export type RouteInfo = { km: number; minutes: number; line: [number, number][] | null; estimated: boolean };
