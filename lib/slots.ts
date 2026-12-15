import { isWithinShopHours, manilaDay } from "./rules";

const WEEKDAY = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric" });

/** The next `days` open days as { value: YYYY-MM-DD, label }. */
export function openDays(now: Date, days = 7): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (let i = 0; out.length < days && i < 14; i++) {
    const noon = new Date(`${manilaDay(new Date(now.getTime() + i * 86400_000))}T12:00:00+08:00`);
    if (i === 0 && now.getTime() >= manilaInstant(manilaDay(now), "18:45").getTime()) continue;
    if (isWithinShopHours(noon)) out.push({ value: manilaDay(noon), label: i === 0 ? `Today, ${WEEKDAY.format(noon)}` : WEEKDAY.format(noon) });
  }
  return out;
}

/** Pickup times every 15 minutes inside shop hours, 06:30–18:45. */
export function timeSlots(): { value: string; label: string }[] {
  const out: { value: string; label: string }[] = [];
  for (let m = 6 * 60 + 30; m < 19 * 60; m += 15) {
    const h = Math.floor(m / 60), mm = m % 60;
    out.push({
      value: `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
      label: `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`,
    });
  }
  return out;
}

/** "2026-12-16" + "10:15" → the instant in Manila time. */
export function manilaInstant(day: string, time: string): Date {
  return new Date(`${day}T${time}:00+08:00`);
}
