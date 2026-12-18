"use client";

import { useSyncExternalStore } from "react";
import type { Place } from "./geo";

/** The last delivery spot used on this phone, so the next checkout starts with it. */
const KEY = "s7-last-place";
let raw: string | null | undefined;
let parsed: Place | null = null;

function read(): Place | null {
  const now = localStorage.getItem(KEY);
  if (now !== raw) {
    raw = now;
    try { parsed = now ? (JSON.parse(now) as Place) : null; } catch { parsed = null; }
  }
  return parsed;
}

export function useLastPlace(): Place | null {
  return useSyncExternalStore((cb) => { addEventListener("storage", cb); return () => removeEventListener("storage", cb); }, read, () => null);
}

export function rememberPlace(p: Place) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode: fine */ }
}
