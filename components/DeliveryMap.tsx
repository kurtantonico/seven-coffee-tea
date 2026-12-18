"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MlMap, Marker, StyleSpecification } from "maplibre-gl";
import { CAFE, type LatLng } from "@/lib/geo";

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
let styleCache: Promise<StyleSpecification> | null = null;

/** OpenFreeMap's Positron, recoloured with the app's own primitives (white land, sky water, mint parks). */
function appStyle(): Promise<StyleSpecification> {
  styleCache ??= fetch(STYLE_URL).then((r) => r.json()).then((style: StyleSpecification) => {
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    const paint: Record<string, Record<string, string | number>> = {
      background: { "background-color": v("--oat-50") },
      park: { "fill-color": v("--sage-200"), "fill-opacity": 0.9 },
      landcover_wood: { "fill-color": v("--sage-200"), "fill-opacity": 0.6 },
      water: { "fill-color": v("--teal-100") },
      waterway: { "line-color": v("--teal-100") },
      landuse_residential: { "fill-color": v("--cream-100") },
      building: { "fill-color": v("--cream-200"), "fill-outline-color": v("--cream-200") },
      highway_minor: { "line-color": v("--cream-200") },
      highway_major_casing: { "line-color": v("--cream-300") },
      highway_major_inner: { "line-color": v("--white") },
      highway_major_subtle: { "line-color": v("--cream-200") },
      highway_motorway_casing: { "line-color": v("--cream-300") },
      highway_motorway_inner: { "line-color": v("--butter-200") },
      highway_motorway_subtle: { "line-color": v("--butter-200") },
    };
    for (const layer of style.layers) {
      const p = paint[layer.id];
      if (p) layer.paint = { ...(layer.paint ?? {}), ...p } as never;
      if (layer.type === "symbol") {
        layer.paint = { ...(layer.paint ?? {}), "text-color": v("--slate-500"), "text-halo-color": v("--oat-50"), "text-halo-width": 1.5 } as never;
      }
      if (layer.id.startsWith("railway")) layer.paint = { ...(layer.paint ?? {}), "line-color": v("--cream-300") } as never;
    }
    return style;
  }).catch((e) => { styleCache = null; throw e; });
  return styleCache;
}

function pin(kind: "cafe" | "drop") {
  const el = document.createElement("div");
  el.className = "map-pin";
  el.innerHTML = kind === "cafe"
    ? '<span class="map-pin-cafe">7</span>'
    : '<span class="map-pin-drop"><span></span></span>';
  el.setAttribute("aria-hidden", "true");
  return el;
}

/**
 * The café, the customer's pin and the road between them. Drag the pin (or tap the map) to
 * fine-tune the spot; `onMove` gets the new position.
 */
export function DeliveryMap({ to, line, onMove, className = "h-52" }: {
  to: LatLng; line?: [number, number][] | null; onMove?: (p: LatLng) => void; className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const drop = useRef<Marker | null>(null);
  const moveRef = useRef(onMove);
  const [failed, setFailed] = useState(false);
  useEffect(() => { moveRef.current = onMove; }, [onMove]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [{ default: ml }, style] = await Promise.all([import("maplibre-gl"), appStyle()]);
        if (cancelled || !box.current) return;
        const m = new ml.Map({
          container: box.current, style, center: [to.lng, to.lat], zoom: 14, attributionControl: { compact: true },
          dragRotate: false, pitchWithRotate: false, cooperativeGestures: true,
        });
        m.touchZoomRotate.disableRotation();
        new ml.Marker({ element: pin("cafe") }).setLngLat([CAFE.lng, CAFE.lat]).addTo(m);
        const d = new ml.Marker({ element: pin("drop"), draggable: !!moveRef.current, anchor: "bottom" }).setLngLat([to.lng, to.lat]).addTo(m);
        d.on("dragend", () => { const p = d.getLngLat(); moveRef.current?.({ lat: p.lat, lng: p.lng }); });
        if (moveRef.current) m.on("click", (e) => { d.setLngLat(e.lngLat); moveRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }); });
        m.on("load", () => {
          const css = getComputedStyle(document.documentElement);
          m.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
          m.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": css.getPropertyValue("--white").trim(), "line-width": 8 } });
          m.addLayer({ id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": css.getPropertyValue("--teal-900").trim(), "line-width": 4, "line-opacity": 0 , "line-opacity-transition": { duration: 400, delay: 0 } } });
          m.fire("routeready");
        });
        map.current = m; drop.current = d;
      } catch { if (!cancelled) setFailed(true); }
    })();
    return () => { cancelled = true; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the map is created once; later props update it below
  }, []);

  // Follow the pin and the route.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    drop.current?.setLngLat([to.lng, to.lat]);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const apply = () => {
      const src = m.getSource("route") as import("maplibre-gl").GeoJSONSource | undefined;
      src?.setData({ type: "FeatureCollection", features: line ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } }] : [] });
      if (m.getLayer("route")) m.setPaintProperty("route", "line-opacity", line ? 1 : 0);
      const pts: [number, number][] = [[CAFE.lng, CAFE.lat], [to.lng, to.lat], ...(line ?? [])];
      const lngs = pts.map((p) => p[0]), lats = pts.map((p) => p[1]);
      m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        { padding: 48, maxZoom: 16, duration: reduce ? 0 : 700 });
    };
    if (m.isStyleLoaded() && m.getSource("route")) apply(); else m.once("routeready", apply);
  }, [to.lat, to.lng, line]);

  if (failed) return null;
  return <div ref={box} className={`map-in overflow-hidden rounded-2xl bg-surface ${className}`} role="img" aria-label="Map of the café and your delivery address" />;
}
