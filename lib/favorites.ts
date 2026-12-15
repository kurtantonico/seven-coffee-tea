"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Hearted drinks, kept on this phone (product ids). */
const KEY = "s7-favorites";
const listeners = new Set<() => void>();
let cache: string[] | null = null;
const EMPTY: string[] = [];

function read(): string[] {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); cache = Array.isArray(v) ? v : []; } catch { cache = []; }
  return cache!;
}
function subscribe(cb: () => void) { listeners.add(cb); return () => { listeners.delete(cb); }; }

export function useFavorites() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((id: string) => {
    const next = read().includes(id) ? read().filter((x) => x !== id) : [id, ...read()];
    cache = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    listeners.forEach((l) => l());
  }, []);
  return { ids, has: (id: string) => ids.includes(id), toggle };
}
