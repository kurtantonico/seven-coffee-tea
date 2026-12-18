import { describe, expect, it } from "vitest";
import { CAFE, haversineKm, placeLabel, roadKmFallback } from "@/lib/geo";

describe("geo", () => {
  it("knows where the café is (Aurora Plaza, Project 4, Quezon City)", () => {
    expect(CAFE.lat).toBeCloseTo(14.6264, 3);
    expect(CAFE.lng).toBeCloseTo(121.061, 3);
  });

  it("measures straight-line distance in km", () => {
    // Café to Araneta City, Cubao is about 1.1 km as the crow flies
    expect(haversineKm(CAFE, { lat: 14.6196, lng: 121.0533 })).toBeGreaterThan(1);
    expect(haversineKm(CAFE, { lat: 14.6196, lng: 121.0533 })).toBeLessThan(1.5);
    expect(haversineKm(CAFE, CAFE)).toBe(0);
  });

  it("guesses road distance when routing is unavailable", () => {
    expect(roadKmFallback(2)).toBeCloseTo(2.8, 5);
  });

  it("builds a readable label from a Photon place", () => {
    expect(placeLabel({ name: "Aurora Plaza", housenumber: "936", street: "Aurora Boulevard", district: "Project 4", city: "Quezon City" }))
      .toEqual({ title: "Aurora Plaza", subtitle: "936 Aurora Boulevard, Project 4, Quezon City" });
    expect(placeLabel({ housenumber: "12", street: "Kamuning Road", city: "Quezon City" }))
      .toEqual({ title: "12 Kamuning Road", subtitle: "Quezon City" });
  });
});
