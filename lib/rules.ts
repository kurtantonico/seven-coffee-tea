const TZ = "Asia/Manila";
const OPEN_MINUTES = 6 * 60 + 30; // 6:30 AM
const CLOSE_MINUTES = 19 * 60; // 7:00 PM
const OPEN_WEEKDAYS = new Set(["Tue", "Wed", "Thu", "Fri", "Sat"]);

export const MAX_CUPS = 30;
export const BULK_MIN_CUPS = 10;

function manilaParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, weekday: "short", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return {
    weekday: get("weekday"), year: get("year"), month: get("month"), day: get("day"),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** The Manila calendar day as YYYY-MM-DD. */
export function manilaDay(d: Date): string {
  const p = manilaParts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

export function isWithinShopHours(d: Date): boolean {
  const p = manilaParts(d);
  return OPEN_WEEKDAYS.has(p.weekday) && p.minutes >= OPEN_MINUTES && p.minutes < CLOSE_MINUTES;
}

export function cupCount(lines: { qty: number }[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

export function isBulk(cups: number): boolean {
  return cups >= BULK_MIN_CUPS;
}

export function validateCups(cups: number): string | null {
  if (cups < 1) return "Add at least one drink.";
  if (cups > MAX_CUPS) return "For orders above 30 cups, please message the shop.";
  return null;
}

/** Minimum down payment, rounded up to the centavo. */
export function minDownPayment(total: number, percent = 50): number {
  return Math.ceil((total * percent) / 100);
}

export function validatePickupTime(pickup: Date, now: Date, bulk: boolean, leadHours = 2): string | null {
  if (pickup.getTime() < now.getTime()) return "Pickup time is in the past.";
  if (bulk && pickup.getTime() - now.getTime() < leadHours * 3600_000) {
    return `Bulk orders must be scheduled at least ${leadHours} hours ahead.`;
  }
  if (!isWithinShopHours(pickup)) return "Please choose a time within shop hours (Tue–Sat, 6:30 AM–7:00 PM).";
  return null;
}

/** Delivery leaves as soon as the order is ready: no scheduled deliveries, and bulk orders are pickup only. */
export function validateDelivery(when: "asap" | "later", bulk: boolean, leadHours = 2): string | null {
  if (when === "later") return "Delivery goes out as soon as your order is ready. Scheduling is for pickup.";
  if (bulk) return `Bulk orders are pickup only, scheduled at least ${leadHours} hours ahead.`;
  return null;
}
