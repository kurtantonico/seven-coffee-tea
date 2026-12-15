import { describe, expect, it } from "vitest";
import { manilaInstant, openDays, timeSlots } from "@/lib/slots";

describe("pickup slots", () => {
  it("lists only Tue–Sat", () => {
    // Sunday 2026-12-13 10:00 Manila
    const days = openDays(new Date("2026-12-13T10:00:00+08:00"), 5).map((d) => d.value);
    expect(days).toEqual(["2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]);
  });
  it("skips today once the last pickup slot has passed", () => {
    // Tuesday 2026-12-15 19:48 Manila
    expect(openDays(new Date("2026-12-15T19:48:00+08:00"), 2).map((d) => d.value)).toEqual(["2026-12-16", "2026-12-17"]);
    // Tuesday 2026-12-15 08:00 Manila keeps today
    expect(openDays(new Date("2026-12-15T08:00:00+08:00"), 1)[0].label).toMatch(/^Today/);
  });
  it("offers times from 6:30 AM to 6:45 PM", () => {
    const t = timeSlots();
    expect(t[0]).toEqual({ value: "06:30", label: "6:30 AM" });
    expect(t.at(-1)).toEqual({ value: "18:45", label: "6:45 PM" });
  });
  it("reads a slot as Manila time", () => {
    expect(manilaInstant("2026-12-16", "10:15").toISOString()).toBe("2026-12-16T02:15:00.000Z");
  });
});
