"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { pesosToCentavos } from "@/lib/money";
import { createServerSupabase } from "@/lib/supabase/server";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function addExpense(day: string, purpose: string, pesos: string): Promise<string | null> {
  await requireStaff(["admin"]);
  if (!DAY.test(day)) return "Pick a day.";
  let amount: number;
  try { amount = pesosToCentavos(pesos); } catch (e) { return (e as Error).message; }
  const { error } = await (await createServerSupabase()).rpc("add_expense", { p_day: day, p_purpose: purpose, p_amount: amount });
  if (error) return error.message;
  revalidatePath("/staff/admin/reports");
  return null;
}

export async function saveReconciliation(day: string, pesos: string, note: string): Promise<{ error: string } | { recorded: number; actual: number; difference: number }> {
  await requireStaff(["admin"]);
  if (!DAY.test(day)) return { error: "Pick a day." };
  let actual: number;
  try { actual = pesosToCentavos(pesos); } catch (e) { return { error: (e as Error).message }; }
  const { data, error } = await (await createServerSupabase()).rpc("save_reconciliation", { p_day: day, p_actual: actual, p_note: note });
  if (error) return { error: error.message };
  revalidatePath("/staff/admin/reports");
  return data;
}
