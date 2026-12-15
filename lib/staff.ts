import { z } from "zod";
import type { Role } from "./types";

export const pinSchema = z.string().regex(/^\d{6}$/, "PIN must be exactly 6 digits.");

export function staffEmail(username: string): string {
  return `${username.trim().toLowerCase()}@staff.local`;
}

export function roleHome(role: Role): string {
  return { admin: "/staff/admin/reports", cashier: "/staff/counter", barista: "/staff/queue" }[role];
}

export type SignInTarget =
  | { kind: "staff" | "customer"; email: string; password: string }
  | { error: string };

/**
 * One sign-in form for everyone: an email is a customer account, a bare username is staff
 * (with a 6-digit PIN). The role then decides where the person lands.
 */
export function resolveSignIn(identifier: string, secret: string): SignInTarget {
  const id = identifier.trim().toLowerCase();
  if (!id) return { error: "Enter your email or username." };
  if (!secret) return { error: "Enter your password." };
  if (id.includes("@")) {
    if (id.endsWith("@staff.local")) return { error: "Wrong email or password." };
    return { kind: "customer", email: id, password: secret };
  }
  if (!pinSchema.safeParse(secret).success) return { error: "Wrong username or PIN." };
  return { kind: "staff", email: staffEmail(id), password: secret };
}

/** Only same-site paths are allowed as a post-sign-in destination. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
