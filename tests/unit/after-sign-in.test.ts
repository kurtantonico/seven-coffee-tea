import { describe, expect, it } from "vitest";
import { destinationAfterSignIn } from "@/lib/after-sign-in";

describe("where a person lands after confirming or signing in", () => {
  it("sends active staff to their role's home", () => {
    expect(destinationAfterSignIn({ staff: { role: "barista", active: true }, profile: null }, "/")).toBe("/staff/queue");
  });
  it("stops deactivated staff at sign-in", () => {
    expect(destinationAfterSignIn({ staff: { role: "cashier", active: false }, profile: null }, "/")).toBe("/login?error=inactive");
  });
  it("asks a new customer for mobile and address once", () => {
    expect(destinationAfterSignIn({ staff: null, profile: null }, "/checkout")).toBe("/account?welcome=1&next=%2Fcheckout");
    expect(destinationAfterSignIn({ staff: null, profile: { phone: "0917", address: "" } }, "/")).toBe("/account?welcome=1&next=%2F");
  });
  it("sends a customer with details straight to where they were going", () => {
    expect(destinationAfterSignIn({ staff: null, profile: { phone: "0917", address: "QC" } }, "/checkout")).toBe("/checkout");
  });
});
