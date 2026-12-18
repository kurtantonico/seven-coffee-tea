"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Place } from "@/lib/geo";
import { PinIcon, SearchIcon } from "./icons";

/**
 * Address box with suggestions as you type (OpenStreetMap via /api/places). Pick one with a
 * tap or the arrow keys and Enter. "Use my location" asks the phone where it is.
 */
export function AddressSearch({ place, onPick }: { place: Place | null; onPick: (p: Place) => void }) {
  const [text, setText] = useState(place ? place.title : "");
  const [items, setItems] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const listId = useId();
  const typed = useRef(false);

  useEffect(() => {
    if (!typed.current) return;
    const q = text.trim();
    if (q.length < 3) { queueMicrotask(() => { setItems([]); setBusy(false); }); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const data = await res.json();
        if (!res.ok) { setNote(data.error ?? "Address search is busy."); setItems([]); }
        else { setNote(data.length ? null : "No match. Try a street, building or barangay."); setItems(data); setActive(0); setOpen(true); }
      } catch (e) { if ((e as Error).name !== "AbortError") setNote("Address search is offline. Try again."); }
      finally { if (!ctrl.signal.aborted) setBusy(false); }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [text]);

  const pick = (p: Place) => { typed.current = false; setText(p.title); setOpen(false); setItems([]); setNote(null); onPick(p); };

  const locate = () => {
    if (!navigator.geolocation) { setNote("This phone can't share its location."); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const r = await fetch(`/api/places/reverse?lat=${coords.latitude}&lng=${coords.longitude}`);
      setBusy(false);
      if (r.ok) pick(await r.json()); else setNote("Couldn't find that spot. Type your address instead.");
    }, () => { setBusy(false); setNote("Location is off. Type your address instead."); }, { enableHighAccuracy: true, timeout: 10_000 });
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-xl field-shell px-3 focus-within:ring-2 focus-within:ring-brand/40">
        <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
        <input value={text} role="combobox" aria-expanded={open && items.length > 0} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined} aria-label="Search your delivery address"
          placeholder="Search street, building or barangay" autoComplete="off" enterKeyHint="search"
          onChange={(e) => { typed.current = true; setText(e.target.value); }}
          onFocus={() => items.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (!open || !items.length) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + items.length) % items.length); }
            else if (e.key === "Enter") { e.preventDefault(); pick(items[active]); }
            else if (e.key === "Escape") setOpen(false);
          }}
          className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70" />
        {busy && <span aria-hidden className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-ink/15 border-t-ink" />}
      </div>
      {!place && !text && (
        <button type="button" onClick={locate} className="press mt-2 flex items-center gap-1.5 text-sm font-semibold"><PinIcon className="h-4 w-4" />Use my current location</button>
      )}
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      {open && items.length > 0 && (
        <ul id={listId} role="listbox" className="suggest absolute inset-x-0 top-12 z-30 overflow-hidden rounded-2xl bg-mist py-1 shadow-xl ring-1 ring-ink/5">
          {items.map((p, i) => (
            <li key={`${p.lat},${p.lng},${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)} onMouseEnter={() => setActive(i)}
              className={`suggest-row flex cursor-pointer items-start gap-3 px-3 py-2.5 ${i === active ? "bg-card" : ""}`}
              style={{ "--d": `${i * 25}ms` } as React.CSSProperties}>
              <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{p.title}</span>
                {p.subtitle && <span className="block truncate text-xs text-muted">{p.subtitle}</span>}
              </span>
            </li>
          ))}
          <li className="px-3 pb-1.5 pt-1 text-[10px] text-muted">Search by OpenStreetMap</li>
        </ul>
      )}
    </div>
  );
}
