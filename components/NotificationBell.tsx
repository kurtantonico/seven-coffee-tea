"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { buildNotifications, type NotifiableOrder } from "@/lib/notifications";
import { readOrderTokens } from "@/lib/order-history";
import { BottomSheet } from "./BottomSheet";
import { BellIcon, ChevronRightIcon } from "./icons";

const SEEN_KEY = "s7-seen-status";
const WHEN = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const RECENT_MS = 14 * 24 * 3600_000;

function readSeen(): Record<string, string> | null {
  try { const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "null"); return v && typeof v === "object" ? v : null; } catch { return null; }
}
function writeSeen(map: Record<string, string>) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(map)); } catch { /* private mode */ }
}

/**
 * The bell on Home: updates for orders placed on this phone. A dot marks a status you haven't
 * seen; opening the sheet marks them seen. Refreshes every 30 s while an order is in progress.
 */
export function NotificationBell() {
  const [orders, setOrders] = useState<NotifiableOrder[] | null>(null);
  const [seen, setSeen] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const bell = useRef<HTMLButtonElement>(null);
  const lastUnread = useRef(0);

  const load = useCallback(async () => {
    const tokens = readOrderTokens();
    if (!tokens.length) { setOrders([]); return; }
    try {
      const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tokens }) });
      const rows: NotifiableOrder[] = r.ok ? await r.json() : [];
      const recent = rows.filter((o) => Date.now() - new Date(o.created_at).getTime() < RECENT_MS).slice(0, 12);
      let s = readSeen();
      if (!s) { // first time: finished orders don't count as news
        s = Object.fromEntries(recent.filter((o) => ["picked_up", "delivered", "cancelled"].includes(o.status)).map((o) => [o.code, o.status]));
        writeSeen(s);
      }
      setSeen(s);
      setOrders(recent);
    } catch { setOrders((o) => o ?? []); }
  }, []);

  useEffect(() => { queueMicrotask(load); }, [load]);
  const { items, unread } = buildNotifications(orders ?? [], seen);
  const anyOngoing = items.some((i) => i.ongoing);
  useEffect(() => {
    if (!anyOngoing) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30_000);
    return () => clearInterval(t);
  }, [anyOngoing, load]);

  // A new update gives the bell one small ring.
  useEffect(() => {
    if (unread > lastUnread.current && bell.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      bell.current.querySelector("svg")?.animate(
        [{ transform: "rotate(0)" }, { transform: "rotate(14deg)" }, { transform: "rotate(-10deg)" }, { transform: "rotate(6deg)" }, { transform: "rotate(0)" }],
        { duration: 600, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    }
    lastUnread.current = unread;
  }, [unread]);

  const openSheet = () => {
    setOpen(true);
    load();
    const next = { ...seen, ...Object.fromEntries(items.map((i) => [i.code, i.status])) };
    writeSeen(next);
    setSeen(next);
  };

  return (
    <>
      <button ref={bell} type="button" onClick={openSheet} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        className="press relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-ink/10">
        <BellIcon className="h-6 w-6 origin-top" />
        {unread > 0 && (
          <span aria-hidden className="bell-dot absolute right-3 top-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-lime px-1 text-[10px] font-bold leading-none text-mist ring-2 ring-mist">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <BottomSheet title="Notifications" onClose={() => setOpen(false)}>
          {(close) => (
            <div className="flex flex-col px-5 pb-6">
              {orders === null && <div className="flex animate-pulse flex-col gap-3 pt-1">{[0, 1].map((i) => <div key={i} className="h-16 rounded-2xl bg-card" />)}</div>}
              {orders !== null && items.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sky"><BellIcon className="h-7 w-7" /></span>
                  <p className="font-semibold">No updates yet</p>
                  <p className="text-sm text-muted">Order something and its progress shows up here.</p>
                </div>
              )}
              <ul className="flex flex-col gap-2 pt-1">
                {items.map((n, i) => (
                  <li key={n.code} className="line-in" style={{ animationDelay: `${i * 40}ms` }}>
                    <Link href={`/track/${n.tracking_token}`} onClick={close}
                      className="press flex items-center gap-3 rounded-2xl bg-card p-3">
                      <span aria-hidden className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${n.status === "cancelled" ? "bg-alert/15" : n.ongoing ? "bg-mint" : "bg-mist"}`}>
                        <span className={`h-2.5 w-2.5 rounded-full ${n.status === "cancelled" ? "bg-alert" : n.ongoing ? "bg-leaf" : "bg-muted"}`} />
                        {n.ongoing && <span className="live-dot absolute h-2.5 w-2.5 rounded-full bg-leaf" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                          {n.code}{n.unseen && <span className="rounded-full bg-lime px-1.5 py-0.5 text-[10px] font-bold text-mist">New</span>}
                        </span>
                        <span className="block text-sm">{n.message}</span>
                        <span className="block truncate text-xs text-muted">{n.items ? `${n.items} · ` : ""}{WHEN.format(new Date(n.created_at))}</span>
                      </span>
                      <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </BottomSheet>
      )}
    </>
  );
}
