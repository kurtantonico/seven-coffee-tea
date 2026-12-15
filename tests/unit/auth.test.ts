import { describe, expect, it } from "vitest";
import { pinSchema, roleHome, staffEmail } from "@/lib/staff";

describe("staff helpers", () => {
  it("maps a username to its hidden auth email", () => {
    expect(staffEmail("Kevin")).toBe("kevin@staff.local");
  });
  it("sends each role to its home screen", () => {
    expect(roleHome("barista")).toBe("/staff/queue");
    expect(roleHome("cashier")).toBe("/staff/counter");
    expect(roleHome("admin")).toBe("/staff/admin/reports");
  });
  it("accepts only 6-digit PINs", () => {
    expect(pinSchema.safeParse("123456").success).toBe(true);
    for (const bad of ["12345", "abcdef", "1234567"]) expect(pinSchema.safeParse(bad).success).toBe(false);
  });
});
