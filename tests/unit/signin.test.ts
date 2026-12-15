import { describe, expect, it } from "vitest";
import { resolveSignIn, safeNext } from "@/lib/staff";

describe("resolveSignIn", () => {
  it("treats an email as a customer account", () => {
    expect(resolveSignIn(" Ana@Example.com ", "secret123")).toEqual({ kind: "customer", email: "ana@example.com", password: "secret123" });
  });
  it("treats a username as staff, with a 6-digit PIN", () => {
    expect(resolveSignIn("Kevin", "123456")).toEqual({ kind: "staff", email: "kevin@staff.local", password: "123456" });
    expect(resolveSignIn("Kevin", "12345")).toEqual({ error: "Wrong username or PIN." });
  });
  it("never lets a customer sign in as a staff address", () => {
    expect(resolveSignIn("kevin@staff.local", "123456")).toEqual({ error: "Wrong email or password." });
  });
  it("needs both fields", () => {
    expect(resolveSignIn("", "x")).toEqual({ error: "Enter your email or username." });
    expect(resolveSignIn("ana@example.com", "")).toEqual({ error: "Enter your password." });
  });
});

describe("safeNext", () => {
  it("keeps same-site paths only", () => {
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});
