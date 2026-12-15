import { z } from "zod";
import type { Role } from "./types";

export const pinSchema = z.string().regex(/^\d{6}$/, "PIN must be exactly 6 digits.");

export function staffEmail(username: string): string {
  return `${username.trim().toLowerCase()}@staff.local`;
}

export function roleHome(role: Role): string {
  return { admin: "/staff/admin/reports", cashier: "/staff/counter", barista: "/staff/queue" }[role];
}
